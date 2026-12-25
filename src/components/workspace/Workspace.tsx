"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useDeferredValue, useEffect, useMemo, useState } from "react";
import { coverGeometry } from "@/lib/kdp/geometry";
import { runPreflight, type Issue } from "@/lib/preflight";
import { loadProject, saveProject } from "@/lib/storage/db";
import { useProjectStore } from "@/lib/storage/store";
import { coverDye } from "@/lib/ui/dye";
import { useDye } from "@/lib/ui/useDye";
import { BriefTab } from "./BriefTab";
import { CoverTab } from "./CoverTab";
import { ExportTab } from "./ExportTab";
import { InteriorTab } from "./InteriorTab";
import { ListingTab } from "./ListingTab";
import { PageThumb } from "./PageThumb";
import { PreflightTab } from "./PreflightTab";
import { QualityTab } from "./QualityTab";
import { ReviewTab } from "./ReviewTab";
import { UploadTab } from "./UploadTab";

export type TabId = "review" | "upload" | "brief" | "interior" | "cover" | "listing" | "quality" | "preflight" | "export";

/** In the order a book goes through them. */
const PARTS: { label: string; tabs: { id: TabId; label: string }[] }[] = [
  {
    label: "Make",
    tabs: [
      { id: "brief", label: "Brief" },
      { id: "interior", label: "Interior" },
      { id: "cover", label: "Cover" },
      { id: "listing", label: "Listing" },
    ],
  },
  {
    label: "Check",
    tabs: [
      { id: "review", label: "Review & Publish" },
      { id: "quality", label: "Quality" },
      { id: "preflight", label: "Preflight" },
    ],
  },
  {
    label: "Publish",
    tabs: [
      { id: "export", label: "Export" },
      { id: "upload", label: "Upload to KDP" },
    ],
  },
];
const TABS = PARTS.flatMap((p) => p.tabs);

/** The tab each project was last left on, so reopening a book returns to where you were. */
const tabKey = (id: string) => `bookstudio:tab:${id}`;
const isTab = (t: string | null): t is TabId => TABS.some((x) => x.id === t);

export interface Focus {
  pageIndex: number;
  elementId: string | null;
}

export function Workspace() {
  const params = useParams<{ id: string }>();
  const project = useProjectStore((s) => s.project);
  const setProject = useProjectStore((s) => s.setProject);
  const undo = useProjectStore((s) => s.undo);
  const redo = useProjectStore((s) => s.redo);
  const canUndo = useProjectStore((s) => s.past.length > 0);
  const canRedo = useProjectStore((s) => s.future.length > 0);
  const savedAt = useProjectStore((s) => s.savedAt);
  const markSaved = useProjectStore((s) => s.markSaved);
  const [loaded, setLoaded] = useState<{ id: string; status: "missing" | "ready" } | null>(null);
  const status = loaded?.id === params.id ? loaded.status : "loading";
  const [tab, setTab] = useState<TabId>("interior");
  const [focus, setFocus] = useState<Focus>({ pageIndex: 0, elementId: null });

  useEffect(() => {
    let cancelled = false;
    loadProject(params.id).then((p) => {
      if (cancelled) return;
      if (!p) return setLoaded({ id: params.id, status: "missing" });
      setProject(p);
      setLoaded({ id: params.id, status: "ready" });
      const hash = window.location.hash.slice(1);
      let last: string | null = null;
      try {
        last = localStorage.getItem(tabKey(params.id));
      } catch {}
      if (isTab(hash)) setTab(hash);
      else if (isTab(last)) setTab(last);
    });
    return () => {
      cancelled = true;
      setProject(null);
    };
  }, [params.id, setProject]);

  // Autosave (debounced)
  useEffect(() => {
    if (!project || project.updatedAt === savedAt) return;
    const t = setTimeout(() => {
      saveProject(project).then(() => markSaved(project.updatedAt));
    }, 600);
    return () => clearTimeout(t);
  }, [project, savedAt, markSaved]);

  // Ask before leaving while an edit is still waiting to be saved.
  const dirty = !!project && project.updatedAt !== savedAt;
  useEffect(() => {
    if (!dirty) return;
    const onLeave = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", onLeave);
    return () => window.removeEventListener("beforeunload", onLeave);
  }, [dirty]);

  // Ctrl+S saves now instead of opening the browser's "Save page" dialog.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== "s") return;
      e.preventDefault();
      const p = useProjectStore.getState().project;
      if (p) saveProject(p).then(() => markSaved(p.updatedAt));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [markSaved]);

  // Undo / redo shortcuts (not while typing in a form field)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, select, [contenteditable]") || t.tagName === "TEXTAREA") return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo]);

  const cover = project?.cover;
  const dye = useMemo(() => (cover ? coverDye(cover) : null), [cover]);
  useDye(dye);

  // On a phone the tabs scroll sideways: keep the open one in view.
  useEffect(() => {
    if (status === "ready") document.getElementById(`tab-${tab}`)?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [tab, status]);

  const deferred = useDeferredValue(project);
  const report = useMemo(() => (deferred ? runPreflight(deferred) : null), [deferred]);

  const selectTab = useCallback(
    (t: TabId) => {
      setTab(t);
      history.replaceState(null, "", `#${t}`);
      try {
        localStorage.setItem(tabKey(params.id), t);
      } catch {}
    },
    [params.id],
  );

  // Arrow keys, Home and End move between tabs (the WAI-ARIA tabs pattern).
  const onTabKey = (e: React.KeyboardEvent) => {
    const i = TABS.findIndex((t) => t.id === tab);
    const next = e.key === "ArrowRight" ? (i + 1) % TABS.length : e.key === "ArrowLeft" ? (i - 1 + TABS.length) % TABS.length : e.key === "Home" ? 0 : e.key === "End" ? TABS.length - 1 : -1;
    if (next < 0) return;
    e.preventDefault();
    selectTab(TABS[next].id);
    document.getElementById(`tab-${TABS[next].id}`)?.focus();
  };

  const goToIssue = useCallback((issue: Issue) => {
    if (issue.area === "interior") {
      setFocus({ pageIndex: issue.pageIndex ?? 0, elementId: issue.elementId ?? null });
      selectTab("interior");
    } else if (issue.area === "cover") {
      setFocus((f) => ({ ...f, elementId: issue.elementId ?? null }));
      selectTab("cover");
    } else if (issue.area === "listing") selectTab("listing");
    else selectTab("interior");
  }, [selectTab]);

  if (status === "loading") return <div className="page muted">Loading project…</div>;
  if (status === "missing" || !project)
    return (
      <div className="page">
        <div className="page-head">
          <h1>Project not found</h1>
        </div>
        <p>It may have been deleted, or it lives in another browser. Projects are stored in the browser, with a backup on the computer running BookStudio.</p>
        <div className="row">
          <Link className="btn btn-primary" href="/">
            Back to projects
          </Link>
          <Link className="btn" href="/settings">
            Restore from backup
          </Link>
        </div>
      </div>
    );

  const blocking = report?.blocking ?? 0;
  const warnings = report?.checks.filter((c) => c.status === "warn").length ?? 0;
  const saved = savedAt === project.updatedAt;
  const cg = coverGeometry(project.spec, project.interior.pages.length);
  const studio = tab === "interior" || tab === "cover";

  return (
    <div>
      <div className="ws-band">
        <header className="ws-head">
          <button className="ws-cover" style={{ ["--ratio" as string]: `${cg.trimW / cg.trimH}` }} onClick={() => selectTab("cover")} aria-label="Go to the cover">
            <PageThumb elements={project.cover.elements} widthPt={cg.trimW} heightPt={cg.trimH} originX={-cg.front.x} originY={-cg.front.y} background={project.cover.background} assets={project.assets} px={44} alt="" />
          </button>
          <h1 className="ws-title" title={project.name}>
            {project.metadata.title || project.name}
          </h1>
          <span className="ws-size">
            {project.interior.pages.length} pages, {project.spec.widthIn}&quot; × {project.spec.heightIn}&quot;
          </span>
          <span className="spacer" />
          <span className="ws-saved" aria-live="polite" title="Changes save automatically in this browser (Ctrl+S saves now)">
            {saved ? "Saved" : "Saving…"}
          </span>
          <button className="badge ws-checks" style={{ ["--state" as string]: `var(--${blocking ? "fail" : warnings ? "warn" : "pass"})` }} onClick={() => selectTab("preflight")} aria-label={`Preflight: ${report?.passed} of ${report?.total} checks pass`}>
            {blocking ? `${blocking} to fix` : warnings ? `${warnings} ${warnings === 1 ? "warning" : "warnings"}` : "Passes KDP's rules"}
          </button>
          <div className="btn-group">
            <button className="btn btn-sm" onClick={undo} disabled={!canUndo} title="Undo (Ctrl+Z)">
              Undo
            </button>
            <button className="btn btn-sm" onClick={redo} disabled={!canRedo} title="Redo (Ctrl+Shift+Z)">
              Redo
            </button>
          </div>
        </header>
        <div className="ws-tabs">
          <div className="tabs" role="tablist" aria-label="Project sections" onKeyDown={onTabKey}>
            {PARTS.map((part) => (
              <div key={part.label} className="tab-part" role="presentation">
                <span aria-hidden>{part.label}</span>
                {part.tabs.map((t) => (
                  <button key={t.id} role="tab" id={`tab-${t.id}`} aria-controls={`panel-${t.id}`} aria-selected={tab === t.id} tabIndex={tab === t.id ? 0 : -1} className="tab" onClick={() => selectTab(t.id)}>
                    {t.label}
                    {t.id === "preflight" && blocking > 0 && <span className="badge badge-fail">{blocking}</span>}
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
      <section className={`ws-body${studio ? " studio-open" : ""}`} role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        {tab === "review" && report && <ReviewTab report={report} onGo={selectTab} />}
        {tab === "upload" && report && <UploadTab key={project.id} report={report} onGo={selectTab} />}
        {tab === "brief" && <BriefTab />}
        {tab === "interior" && <InteriorTab focus={focus} setFocus={setFocus} />}
        {tab === "cover" && <CoverTab focusId={focus.elementId} />}
        {tab === "listing" && <ListingTab />}
        {tab === "quality" && <QualityTab onGo={selectTab} />}
        {tab === "preflight" && report && <PreflightTab report={report} onGo={goToIssue} />}
        {tab === "export" && report && <ExportTab report={report} onGoPreflight={() => selectTab("preflight")} />}
      </section>
    </div>
  );
}
