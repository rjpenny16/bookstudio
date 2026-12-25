"use client";

import { useMemo, useState } from "react";
import { downloadPackage, downloadPrintFile } from "@/lib/export/client";
import { TITLE_LIMITS } from "@/lib/kdp/limits";
import type { PreflightReport } from "@/lib/preflight";
import { openFields, publishSheet, reviewTime, type SheetField, type SheetPage } from "@/lib/publish/sheet";
import { editionDraft, editionOf, enabledFormats, FORMAT_LABEL, recordStep, STATUS_LABEL, type KdpStep } from "@/lib/schema/formats";
import type { FormatKind, KdpStatus } from "@/lib/schema/project";
import { useProjectStore } from "@/lib/storage/store";
import { copyText } from "@/lib/util/clipboard";
import type { TabId } from "./Workspace";

/**
 * The last step: KDP open in one window, this in the other. Every field KDP
 * asks for, in its order, with the answer to copy or pick and the files to
 * upload where they are asked for. BookStudio never signs in to KDP.
 */

const KDP_URL = "https://kdp.amazon.com/bookshelf";

const NEXT_STEP: Partial<Record<KdpStatus, { step: KdpStep; label: string }>> = {
  "not-started": { step: "created", label: "I saved it on KDP" },
  planned: { step: "created", label: "I saved it on KDP" },
  created: { step: "submitted", label: "I pressed Publish" },
  submitted: { step: "live", label: "It's live on Amazon" },
};

/** Fields ticked off, kept in this browser so the list survives a reload halfway through. */
const ticksKey = (projectId: string, format: FormatKind) => `bookstudio:kdp-fields:${projectId}:${format}`;
function readTicks(key: string): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "{}") as Record<string, string>;
  } catch {
    return {};
  }
}

const SOURCE_LABEL: Record<NonNullable<SheetField["source"]>, string> = { review: "Go to Review", listing: "Edit on Listing", interior: "Edit on Interior", cover: "Edit on Cover", export: "Open Export" };

function FieldRow({ field, done, busy, onCopy, onTick, onFile, onGo }: { field: SheetField; done: boolean; busy: boolean; onCopy: () => void; onTick: (on: boolean) => void; onFile: () => void; onGo: (tab: TabId) => void }) {
  const long = field.value.length > 120 || field.value.includes("\n");
  return (
    <li className={`kdp-field${done ? " done" : ""}`}>
      <input type="checkbox" aria-label={`${field.label}: done on KDP`} checked={done} disabled={!!field.missing} onChange={(e) => onTick(e.target.checked)} />
      <div className="kdp-field-body">
        <span className="kdp-field-label">{field.label}</span>
        {field.missing ? (
          <span className="kdp-field-missing">{field.missing}</span>
        ) : field.kind === "text" ? (
          <span className={`kdp-value${long ? " long" : ""}`} {...(long ? { role: "group", tabIndex: 0, "aria-label": field.label } : {})}>{field.value || <em className="muted">Leave empty</em>}</span>
        ) : (
          <strong className="kdp-choice">{field.value || <em className="muted">Leave empty</em>}</strong>
        )}
        {field.hint && !field.missing && <span className="field-hint">{field.hint}</span>}
      </div>
      <div className="kdp-field-actions">
        {field.missing && field.source ? (
          <button className="btn btn-sm" onClick={() => onGo(field.source!)}>
            {SOURCE_LABEL[field.source]}
          </button>
        ) : field.missing ? null : field.kind === "text" && field.value ? (
          <button className="btn btn-sm" aria-label={`Copy ${field.label}`} onClick={onCopy}>
            Copy
          </button>
        ) : field.kind === "file" ? (
          <button className="btn btn-sm btn-primary" aria-label={`Download ${field.value}`} disabled={busy} onClick={onFile}>
            {busy && <span className="spinner" />} Download
          </button>
        ) : null}
      </div>
    </li>
  );
}

export function UploadTab({ report, onGo }: { report: PreflightReport; onGo: (tab: TabId) => void }) {
  const project = useProjectStore((s) => s.project)!;
  const update = useProjectStore((s) => s.update);
  const formats = enabledFormats(project);
  const [chosen, setFormat] = useState<FormatKind>("paperback");
  const format = formats.includes(chosen) ? chosen : "paperback";
  const [ticks, setTicks] = useState<Record<FormatKind, Record<string, string>>>(() => ({
    paperback: readTicks(ticksKey(project.id, "paperback")),
    hardcover: readTicks(ticksKey(project.id, "hardcover")),
    ebook: readTicks(ticksKey(project.id, "ebook")),
  }));
  const [busy, setBusy] = useState<string | null>(null);
  const [progress, setProgress] = useState<{ label: string; f: number } | null>(null);
  const [status, setStatus] = useState<{ kind: "pass" | "fail"; text: string } | null>(null);
  const pages = useMemo(() => publishSheet(project, format), [project, format]);
  const open = openFields(pages);
  const edition = editionOf(project, format);
  const next = NEXT_STEP[edition.kdp.status];
  const confirmed = project.metadata.aiDisclosure.confirmed;

  // A field counts as done only while its answer is still the one that was copied.
  const isDone = (f: SheetField) => !f.missing && ticks[format][f.id] === f.value;
  const setTick = (f: SheetField, on: boolean) =>
    setTicks((all) => {
      const mine = { ...all[format] };
      if (on) mine[f.id] = f.value;
      else delete mine[f.id];
      try {
        localStorage.setItem(ticksKey(project.id, format), JSON.stringify(mine));
      } catch {}
      return { ...all, [format]: mine };
    });
  const doneOn = (s: SheetPage) => s.fields.filter(isDone).length;

  const run = async (id: string, fn: () => Promise<void>) => {
    setBusy(id);
    setStatus(null);
    try {
      await fn();
    } catch (e) {
      setStatus({ kind: "fail", text: e instanceof Error ? e.message : String(e) });
    } finally {
      setBusy(null);
      setProgress(null);
    }
  };

  const copy = async (f: SheetField) => {
    if (await copyText(f.value)) {
      setTick(f, true);
      setStatus({ kind: "pass", text: `Copied ${f.label}.` });
    } else setStatus({ kind: "fail", text: "This browser didn't allow copying. Select the text and copy it yourself." });
  };

  const file = (f: SheetField) => {
    if (format === "ebook") return onGo("export");
    return run(f.id, async () => {
      await downloadPrintFile(project, f.file === "cover" ? "cover" : "interior", format, (x) => setProgress({ label: `Making ${f.value}`, f: x }));
      setTick(f, true);
    });
  };

  return (
    <div className="split-aside upload-screen">
      <div className="stack">
        <section className="card stack" aria-labelledby="upload-title">
          <div className="row-between">
            <h2 id="upload-title" style={{ margin: 0 }}>
              Put it on KDP
            </h2>
            <a className="btn btn-primary btn-sm" href={KDP_URL} target="_blank" rel="noreferrer">
              Open KDP in a new tab
            </a>
          </div>
          <p className="muted" style={{ margin: 0 }}>
            On your KDP Bookshelf choose <strong>+ Create</strong>, then <strong>{format === "ebook" ? "Kindle eBook" : FORMAT_LABEL[format]}</strong>. KDP has three pages; the fields below are in the same order. Copy what you type, pick what is bold, and download each file where KDP asks for it.
          </p>
          {formats.length > 1 && (
            <div className="btn-group" role="group" aria-label="Format">
              {formats.map((f) => (
                <button key={f} className="btn btn-sm" aria-pressed={f === format} onClick={() => setFormat(f)}>
                  {FORMAT_LABEL[f]}
                </button>
              ))}
            </div>
          )}
          {report.blocking > 0 && (
            <div className="notice notice-fail">
              {report.blocking} thing{report.blocking > 1 ? "s" : ""} KDP would likely reject. Fix {report.blocking > 1 ? "them" : "it"} first.{" "}
              <button className="btn btn-sm" onClick={() => onGo("preflight")}>
                See what
              </button>
            </div>
          )}
          {!confirmed && (
            <div className="notice notice-warn">
              You haven&apos;t confirmed the AI answers yet.{" "}
              <button className="btn btn-sm" onClick={() => onGo("review")}>
                Go to Review
              </button>
            </div>
          )}
          <div role="status" aria-live="polite">
            {status && <div className={`notice notice-${status.kind}`}>{status.text}</div>}
          </div>
        </section>

        {pages.map((s, i) => (
          <section key={s.id} className="card stack" aria-labelledby={`kdp-${s.id}`}>
            <div className="row-between">
              <h2 id={`kdp-${s.id}`} style={{ margin: 0 }}>
                <span className="kdp-page-number">{i + 1}</span> {s.title}
              </h2>
              <span className={`badge ${doneOn(s) === s.fields.length ? "badge-pass" : ""}`}>
                {doneOn(s)} of {s.fields.length} done
              </span>
            </div>
            <ul className="kdp-fields">
              {s.fields.map((f) => (
                <FieldRow key={f.id} field={f} done={isDone(f)} busy={busy === f.id} onCopy={() => copy(f)} onTick={(on) => setTick(f, on)} onFile={() => file(f)} onGo={onGo} />
              ))}
            </ul>
          </section>
        ))}
      </div>

      <aside className="stack sticky-aside">
        <section className="card stack" aria-labelledby="upload-files">
          <h2 id="upload-files" style={{ margin: 0 }}>
            Uploading later?
          </h2>
          <p className="muted" style={{ margin: 0, fontSize: 13 }}>
            The package has both PDFs, these answers as a text file, the project and a record of what was made with AI.
          </p>
          <button className="btn" disabled={!!busy} onClick={() => run("package", () => downloadPackage(project, report.blocking > 0, (label, f) => setProgress({ label, f })))}>
            {busy === "package" && <span className="spinner" />} Download everything (.zip)
          </button>
          {progress && (
            <div className="progress" role="progressbar" aria-label={progress.label} aria-valuenow={Math.round(progress.f * 100)}>
              <div style={{ width: `${Math.round(progress.f * 100)}%` }} />
            </div>
          )}
        </section>
        <section className="card stack" aria-labelledby="upload-after">
          <h2 id="upload-after" style={{ margin: 0 }}>
            After you upload
          </h2>
          <div className="row">
            <span className="badge">{STATUS_LABEL[edition.kdp.status]}</span>
            {next && (
              <button
                className="btn btn-sm"
                onClick={() =>
                  update((d) => {
                    recordStep(editionDraft(d, format), next.step);
                  })
                }
              >
                {next.label}
              </button>
            )}
          </div>
          {edition.kdp.status === "live" && format === "paperback" && (
            <label className="field">
              ASIN
              <input
                value={project.metadata.asin ?? ""}
                placeholder="e.g. B0D1234567"
                maxLength={10}
                onChange={(e) =>
                  update((d) => {
                    d.metadata.asin = e.target.value.trim().toUpperCase();
                  })
                }
              />
              <span className="field-hint">From its Amazon page. Sales reports then link to this book.</span>
            </label>
          )}
          <ul className="muted" style={{ margin: 0, paddingLeft: 18, fontSize: 13, display: "grid", gap: 6 }}>
            <li>{reviewTime(project)}</li>
            <li>
              KDP lets you create {TITLE_LIMITS.creationsPerFormatPerWeek} new titles a week in each format, counted from Sunday.
            </li>
            <li>The title, subtitle and author are locked once it&apos;s published. Price, keywords and description can change any time.</li>
          </ul>
        </section>
        {open.length > 0 && (
          <section className="card stack" aria-labelledby="upload-open">
            <h2 id="upload-open" style={{ margin: 0 }}>
              Still to fill in
            </h2>
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13 }}>
              {open.map((f) => (
                <li key={f.id}>{f.missing}</li>
              ))}
            </ul>
          </section>
        )}
      </aside>
    </div>
  );
}
