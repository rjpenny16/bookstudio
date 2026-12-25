"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { coverGeometry, findTrim } from "@/lib/kdp/geometry";
import { BOOK_TYPES, type Project } from "@/lib/schema/project";
import { loadProject, type ProjectSummary } from "@/lib/storage/db";
import { PageThumb } from "@/components/workspace/PageThumb";

type SortId = "recent" | "title" | "pages";

const typeLabel = (t: Project["bookType"]) => BOOK_TYPES.find((b) => b.id === t)?.label ?? t;
const nameOf = (p: ProjectSummary) => p.title || p.name;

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
    let stopped = false;
    void loadProject(id).then((x) => !stopped && setP(x ?? null));
    return () => {
      stopped = true;
    };
  }, [id]);
  if (!p) return null;
  const cg = coverGeometry(p.spec, p.interior.pages.length);
  return <PageThumb elements={p.cover.elements} widthPt={cg.trimW} heightPt={cg.trimH} originX={-cg.front.x} originY={-cg.front.y} background={p.cover.background} assets={p.assets} px={220} alt="" />;
}

/** Your books, standing at their real sizes next to each other. */
export function YourBooks({ projects, onDuplicate, onDelete }: { projects: ProjectSummary[] | null; onDuplicate: (id: string) => void; onDelete: (p: ProjectSummary) => void }) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortId>("recent");
  const q = query.trim().toLowerCase();
  const shown = (projects ?? [])
    .filter((p) => !q || `${p.title} ${p.name} ${typeLabel(p.bookType)}`.toLowerCase().includes(q))
    .sort((a, b) => (sort === "title" ? nameOf(a).localeCompare(nameOf(b)) : sort === "pages" ? b.pages - a.pages : b.updatedAt.localeCompare(a.updatedAt)));
  return (
    <section id="your-books" aria-labelledby="your-books-title">
      <div className="row-between">
        <h2 id="your-books-title">Your books</h2>
        {projects && projects.length > 1 && (
          <div className="home-tools">
            <input type="search" aria-label="Search projects" placeholder={`Search ${projects.length} books`} value={query} onChange={(e) => setQuery(e.target.value)} />
            <select aria-label="Sort projects" value={sort} onChange={(e) => setSort(e.target.value as SortId)}>
              <option value="recent">Recently edited</option>
              <option value="title">Title A to Z</option>
              <option value="pages">Most pages</option>
            </select>
          </div>
        )}
      </div>
      {projects === null ? (
        <p className="muted" style={{ marginTop: 22 }}>
          Loading…
        </p>
      ) : projects.length === 0 ? (
        <div className="empty" style={{ marginTop: 22 }}>
          <p>No books yet. The first one you make will stand here.</p>
        </div>
      ) : shown.length === 0 ? (
        <div className="empty" style={{ marginTop: 22 }}>
          <p>No books match &ldquo;{query}&rdquo;.</p>
          <button className="btn btn-sm" onClick={() => setQuery("")}>
            Clear search
          </button>
        </div>
      ) : (
        <div className="bookcase">
          {shown.map((p) => {
            const trim = findTrim(p.trimId);
            const [w, h] = trim ? [trim.widthIn, trim.heightIn] : [6, 9];
            return (
              <article key={p.id} className="standing">
                <Link href={`/projects/${p.id}`} className="standing-book">
                  <span className="standing-cover" style={{ ["--tall" as string]: Math.min(11, h), ["--ratio" as string]: `${w / h}` }}>
                    <span>
                      <CoverThumb id={p.id} />
                    </span>
                  </span>
                  <span className="standing-title">{nameOf(p)}</span>
                </Link>
                <small className="muted">
                  {p.title && p.name !== p.title && (
                    <>
                      {p.name}
                      <br />
                    </>
                  )}
                  {p.pages} pages, {trim?.label ?? p.trimId}
                  <br />
                  <time dateTime={p.updatedAt} title={new Date(p.updatedAt).toLocaleString()}>
                    {edited(p.updatedAt)}
                  </time>
                </small>
                <div className="row">
                  <button className="link-btn" aria-label={`Duplicate ${nameOf(p)}`} onClick={() => onDuplicate(p.id)}>
                    Duplicate
                  </button>
                  <button className="link-btn" aria-label={`Delete ${nameOf(p)}`} onClick={() => onDelete(p)}>
                    Delete
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
