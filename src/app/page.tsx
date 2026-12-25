"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CostEstimate, CoverArtChoice, emptySetup, SetupOptions, SetupReasons, setupSummary, setupToParams, UndrawnNotice, type SetupState } from "@/components/autopilot/SetupForm";
import { Seasons } from "@/components/home/Seasons";
import { Shelf } from "@/components/home/Shelf";
import { StageBook } from "@/components/home/StageBook";
import { YourBooks } from "@/components/home/YourBooks";
import { QuotaStrip } from "@/components/QuotaStrip";
import { CATALOG, kindNamed, subjectOf, topicFor, type CatalogEntry, type Idea } from "@/lib/agent/catalog";
import { aiStatus, type AiStatus } from "@/lib/ai/client";
import { imageStatus, type ImageStatus } from "@/lib/cover/artClient";
import { parseProjectFile } from "@/lib/export/package";
import { refsFromSummaries } from "@/lib/kdp/quota";
import { freshFormats } from "@/lib/schema/formats";
import type { Project } from "@/lib/schema/project";
import { deleteProject, listProjects, loadProject, saveProject, type ProjectSummary } from "@/lib/storage/db";
import { KIND_DYES } from "@/lib/ui/dye";
import { useDye } from "@/lib/ui/useDye";
import { useLive } from "@/lib/ui/useLive";
import { newId } from "@/lib/util/ids";

export default function Home() {
  const router = useRouter();
  const live = useLive();
  const [projects, setProjects] = useState<ProjectSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [setup, setSetup] = useState<SetupState>(emptySetup);
  const [status, setStatus] = useState<AiStatus | null>(null);
  const [images, setImages] = useState<ImageStatus | null>(null);
  const [picked, setPicked] = useState<CatalogEntry>(CATALOG[0]);

  const refresh = () => listProjects().then(setProjects);
  useEffect(() => {
    void refresh();
    aiStatus().then(setStatus).catch(() => setStatus(null));
    imageStatus().then(setImages).catch(() => setImages(null));
  }, []);

  /** The book on the stage: the kind the words name ("large print sudoku"), or else the one taken off the shelf. */
  const kind = kindNamed(setup.topic, picked) ?? picked;
  useDye(KIND_DYES[kind.id]);
  const example = kind.ideas[0];
  /** What will be made. Left empty, the blanks count as what is greyed in them. */
  const ready: SetupState = { ...setup, topic: setup.topic.trim() ? topicFor(kind, setup.topic) : example.topic, audience: setup.audience.trim() || (setup.topic.trim() ? kind.audience : example.audience) };

  /** On a phone the shelf is well below the book: go back up to the one that just came off it. */
  const showStage = () => window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  const pick = (e: CatalogEntry) => {
    setPicked(e);
    setSetup((s) => ({ ...s, topic: "", audience: "", bookType: undefined, trimId: undefined }));
    showStage();
  };
  const applyIdea = (idea: Idea, topic = idea.topic) => setSetup((s) => ({ ...s, topic, audience: idea.audience, bookType: undefined, trimId: undefined }));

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
    void refresh();
  };
  const remove = async (p: ProjectSummary) => {
    if (!confirm(`Delete "${p.title || p.name}"? This cannot be undone.`)) return;
    await deleteProject(p.id);
    void refresh();
  };

  return (
    <>
      <section className="stage" aria-labelledby="make">
        <div className="stage-top">
          <form
            className="make"
            aria-label="Make a book"
            onSubmit={(e) => {
              e.preventDefault();
              const q = setupToParams(ready);
              q.set("go", "1");
              router.push(`/autopilot?${q}`);
            }}
          >
            <h1 id="make">Make {kind.phrase.replace("'", "’")}</h1>
            <div className="blanks">
              <label>
                <span aria-hidden>{kind.link}</span>
                <input aria-label="What is the book about?" readOnly={!live} value={setup.topic} onChange={(e) => setSetup({ ...setup, topic: e.target.value })} placeholder={subjectOf(kind, example.topic)} />
              </label>
              <label>
                <span aria-hidden>for</span>
                <input aria-label="Who is it for?" readOnly={!live} value={setup.audience} onChange={(e) => setSetup({ ...setup, audience: e.target.value })} placeholder={ready.audience} />
              </label>
            </div>
            <div className="ideas" role="group" aria-label={`Ideas for ${kind.phrase}`}>
              {kind.ideas.map((i) => {
                const subject = subjectOf(kind, i.topic);
                return (
                  <button type="button" key={i.topic + i.audience} className="chip" aria-pressed={setup.topic === subject && setup.audience === i.audience} title={`For ${i.audience}`} onClick={() => applyIdea(i, subject)}>
                    {subject}
                  </button>
                );
              })}
            </div>
            {setup.topic.trim() && <UndrawnNotice setup={ready} />}
            <div className="make-go">
              <button disabled={!live} className="btn btn-primary btn-big" type="submit">
                Create my book
              </button>
              <p>You get the pages, cover and listing, checked against KDP&apos;s rules. Nothing is published until you do it.</p>
            </div>
            <details className="make-options">
              <summary><span aria-label="Detected setup">{setupSummary(ready)}</span></summary>
              <p className="field-hint">
                <SetupReasons value={ready} />
              </p>
              <SetupOptions value={setup} onChange={setSetup} images={images} topic={ready.topic} />
              <CoverArtChoice value={setup} onChange={setSetup} images={images} />
            </details>
            {status?.provider !== "offline" && <CostEstimate setup={ready} status={status} images={images} />}
          </form>
          <StageBook entry={kind} />
        </div>
        <Shelf chosen={kind} onChoose={pick} />
      </section>

      <div className="home-body">
        <YourBooks projects={projects} onDuplicate={duplicate} onDelete={remove} />
        {!!projects?.length && <QuotaStrip refs={refsFromSummaries(projects)} />}
        {projects !== null && (
          <Seasons
            onIdea={(i) => {
              applyIdea(i);
              showStage();
            }}
          />
        )}
        <section aria-labelledby="other-ways">
          <h2 id="other-ways" style={{ marginBottom: 20 }}>
            Other ways to start
          </h2>
          <div className="other-ways">
            <Link href="/new" className="other-way">
              <strong>Start from a KDP preset</strong>
              <span>Pick the size, paper and pages, and build the book yourself. Bleed, spine and margins are set for you.</span>
            </Link>
            <button className="other-way" onClick={() => fileRef.current?.click()}>
              <strong>Open a project file</strong>
              <span>Bring in a .bookstudio.json file from another computer.</span>
            </button>
            <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={(e) => importFile(e.target.files?.[0])} />
          </div>
          {error && (
            <div className="notice notice-fail" style={{ marginTop: 14 }}>
              {error}
            </div>
          )}
        </section>
      </div>
    </>
  );
}
