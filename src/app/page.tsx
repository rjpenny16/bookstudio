"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { coverGeometry } from "@/lib/kdp/geometry";
import { parseProjectFile } from "@/lib/export/package";
import { BOOK_TYPES, type Project } from "@/lib/schema/project";
import { deleteProject, listProjects, loadProject, saveProject, type ProjectSummary } from "@/lib/storage/db";
import { freshFormats } from "@/lib/schema/formats";
import { newId } from "@/lib/util/ids";
import { PageThumb } from "@/components/workspace/PageThumb";
import { QuotaStrip } from "@/components/QuotaStrip";
import { refsFromSummaries } from "@/lib/kdp/quota";
import { BookPicker } from "@/components/home/BookPicker";
import { Seasons } from "@/components/home/Seasons";
import { topicFor, type CatalogEntry, type Idea } from "@/lib/agent/catalog";
import { CostEstimate, emptySetup, SetupForm, setupToParams, type SetupState } from "@/components/autopilot/SetupForm";
import { aiStatus, type AiStatus } from "@/lib/ai/client";
import { imageStatus, type ImageStatus } from "@/lib/cover/artClient";

type SortId = "recent" | "title" | "pages";

const typeLabel = (t: Project["bookType"]) => BOOK_TYPES.find((b) => b.id === t)?.label ?? t;

/** "Edited 5 min ago", falling back to the date once it is more than a week old. */
function edited(iso: string): string {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return "Edited just now";
  if (mins < 60) return `Edited ${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `Edited ${hours} h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `Edited ${days} day${days === 1 ? "" : "s"} ago`;
  return `Edited ${new Date(iso).toLocaleDateString()}`;
}

function CoverThumb({ id }: { id: string }) {
  const [p, setP] = useState<Project | null>(null);
  useEffect(() => {
    loadProject(id).then((x) => setP(x ?? null));
  }, [id]);
  if (!p) return null;
  const cg = coverGeometry(p.spec, p.interior.pages.length);
  return <PageThumb elements={p.cover.elements} widthPt={cg.trimW} heightPt={cg.trimH} originX={-cg.front.x} originY={-cg.front.y} background={p.cover.background} assets={p.assets} px={260} alt="" />;
}

export default function Dashboard() {
  const router = useRouter();
  const [projects, setProjects] = useState<ProjectSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [setup, setSetup] = useState<SetupState>(emptySetup);
  const [status, setStatus] = useState<AiStatus | null>(null);
  const [images, setImages] = useState<ImageStatus | null>(null);
  const [kind, setKind] = useState<CatalogEntry | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortId>("recent");

  const refresh = () => listProjects().then(setProjects);
  useEffect(() => {
    refresh();
    aiStatus().then(setStatus).catch(() => setStatus(null));
    imageStatus().then(setImages).catch(() => setImages(null));
  }, []);

  const importFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    try {
      const p = parseProjectFile(await file.text());
      if (await loadProject(p.id)) p.id = newId("prj");
      await saveProject(p);
      router.push(`/projects/${p.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const duplicate = async (id: string) => {
    const p = await loadProject(id);
    if (!p) return;
    const clone = structuredClone(p);
    // A copy is a new KDP title: it starts with no KDP history and no ASIN.
    delete clone.metadata.asin;
    const copy: Project = { ...clone, id: newId("prj"), name: `${p.name} (copy)`, updatedAt: new Date().toISOString(), formats: freshFormats(clone.formats) };
    await saveProject(copy);
    refresh();
  };

  /** An idea fills the form; the kind of book and page size follow from its words. */
  const applyIdea = (idea: Idea) => setSetup((s) => ({ ...s, topic: idea.topic, audience: idea.audience, bookType: undefined, trimId: undefined }));
  const choose = (e: CatalogEntry | null) => {
    setKind(e);
    setSetup((s) => ({ ...s, topic: "", audience: "", bookType: undefined, trimId: undefined }));
    if (e) formRef.current?.scrollIntoView({ block: "start" });
  };
  /** What will be built: the topic says which kind of book it is, even when only a subject was typed. */
  const ready: SetupState = { ...setup, topic: topicFor(kind ?? undefined, setup.topic), audience: setup.audience.trim() || (setup.topic.trim() && kind ? kind.audience : setup.audience) };

  const q = query.trim().toLowerCase();
  const shown = (projects ?? [])
    .filter((p) => !q || `${p.title} ${p.name} ${typeLabel(p.bookType)}`.toLowerCase().includes(q))
    .sort((a, b) => (sort === "title" ? (a.title || a.name).localeCompare(b.title || b.name) : sort === "pages" ? b.pages - a.pages : b.updatedAt.localeCompare(a.updatedAt)));

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Make a book</h1>
          <p>Pick a kind and an idea. You get a finished draft with pages, cover and listing, checked against KDP&apos;s rules, and then every answer for the upload form. Nothing is published until you do it.</p>
        </div>
        {!!projects?.length && (
          <a className="btn" href="#your-books">
            Your books ({projects.length})
          </a>
        )}
      </div>
      <form
        ref={formRef}
        className="card stack quick-start"
        aria-label="Make a book"
        onSubmit={(e) => {
          e.preventDefault();
          if (!ready.topic) return;
          const q = setupToParams(ready);
          q.set("go", "1");
          router.push(`/autopilot?${q}`);
        }}
      >
        <BookPicker chosen={kind} onChoose={choose} topic={setup.topic} onIdea={applyIdea} />
        <div className="quick-start-form stack">
          {!kind && (
            <h2 id="quick-start" style={{ margin: 0 }}>
              Or describe your own
            </h2>
          )}
          <SetupForm value={setup} onChange={setSetup} images={images} kind={kind ?? undefined} />
          <CostEstimate setup={ready} status={status} images={images} />
          <div className="row">
            <button className="btn btn-primary" type="submit" disabled={!ready.topic}>
              Create my book
            </button>
            <span className="muted" style={{ fontSize: 13 }}>
              {status ? `${status.provider === "offline" ? "Offline templates" : status.model}${images?.configured ? ` · cover art by ${images.model}` : ""}` : ""}
            </span>
          </div>
        </div>
      </form>
      {projects !== null && (
        <Seasons
          onIdea={(i) => {
            setKind(null);
            applyIdea(i);
            document.querySelector(".quick-start-form")?.scrollIntoView({ block: "center" });
          }}
        />
      )}
      <div className="hero-actions">
        <Link href="/new" className="action-card">
          <span className="kicker">Blank project</span>
          <strong>Start from a KDP preset</strong>
          <span>Pick trim, paper and an interior generator, and build the book yourself. Bleed, spine and margins are set for you.</span>
        </Link>
        <button className="action-card" onClick={() => fileRef.current?.click()}>
          <span className="kicker">Import</span>
          <strong>Open a project file</strong>
          <span>Load a portable .bookstudio.json project exported from any BookStudio install.</span>
        </button>
        <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={(e) => importFile(e.target.files?.[0])} />
      </div>
      {error && <div className="notice notice-fail" style={{ marginBottom: 16 }}>{error}</div>}
      {!!projects?.length && <QuotaStrip refs={refsFromSummaries(projects)} />}
      <div className="row-between projects-head" id="your-books">
        <h2 style={{ margin: 0 }}>
          Your books{projects?.length ? <span className="muted" style={{ fontWeight: 500 }}> · {projects.length}</span> : null}
        </h2>
        {projects && projects.length > 1 && (
          <div className="row">
            <input type="search" aria-label="Search projects" placeholder="Search projects" value={query} onChange={(e) => setQuery(e.target.value)} style={{ width: 220 }} />
            <select aria-label="Sort projects" value={sort} onChange={(e) => setSort(e.target.value as SortId)} style={{ width: "auto" }}>
              <option value="recent">Recently edited</option>
              <option value="title">Title A to Z</option>
              <option value="pages">Most pages</option>
            </select>
          </div>
        )}
      </div>
      {projects === null ? (
        <p className="muted">Loading…</p>
      ) : projects.length === 0 ? (
        <div className="empty">
          <p>No books yet. Pick a kind above to make your first one.</p>
        </div>
      ) : shown.length === 0 ? (
        <div className="empty">
          <p>No projects match &ldquo;{query}&rdquo;.</p>
          <button className="btn btn-sm" onClick={() => setQuery("")}>
            Clear search
          </button>
        </div>
      ) : (
        <div className="project-grid">
          {shown.map((p) => (
            <div key={p.id} className="stack" style={{ gap: 6 }}>
              <Link href={`/projects/${p.id}`} className="project-card">
                <div className="project-thumb">
                  <CoverThumb id={p.id} />
                </div>
                <strong style={{ fontSize: 13 }}>{p.title || p.name}</strong>
              </Link>
              <span className="muted" style={{ fontSize: 12 }}>
                {p.title && p.name !== p.title && (
                  <>
                    {p.name}
                    <br />
                  </>
                )}
                {typeLabel(p.bookType)} · {p.trimId}" · {p.pages} pp
                <br />
                <time dateTime={p.updatedAt} title={new Date(p.updatedAt).toLocaleString()}>
                  {edited(p.updatedAt)}
                </time>
              </span>
              <div className="row" style={{ gap: 4 }}>
                <button className="btn btn-ghost btn-sm" aria-label={`Duplicate ${p.title || p.name}`} onClick={() => duplicate(p.id)}>
                  Duplicate
                </button>
                <button
                  className="btn btn-ghost btn-sm btn-danger"
                  aria-label={`Delete ${p.title || p.name}`}
                  onClick={async () => {
                    if (!confirm(`Delete "${p.title || p.name}"? This cannot be undone.`)) return;
                    await deleteProject(p.id);
                    refresh();
                  }}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
