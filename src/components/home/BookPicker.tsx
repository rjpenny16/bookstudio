"use client";

import { useEffect, useState } from "react";
import { CATALOG, CATALOG_GROUPS, type CatalogEntry, type Idea } from "@/lib/agent/catalog";
import type { CatalogArt } from "@/lib/agent/catalogArt";
import { PageThumb } from "@/components/workspace/PageThumb";

/** Sample covers and pages, drawn once per visit, one book at a time so the page stays quick to use. */
const drawn = new Map<string, CatalogArt>();

function useCatalogArt(): ReadonlyMap<string, CatalogArt> {
  const [art, setArt] = useState<ReadonlyMap<string, CatalogArt>>(drawn);
  useEffect(() => {
    let stopped = false;
    void import("@/lib/agent/catalogArt").then(async ({ catalogArt }) => {
      for (const e of CATALOG) {
        if (stopped) return;
        if (drawn.has(e.id)) continue;
        drawn.set(e.id, catalogArt(e));
        setArt(new Map(drawn));
        await new Promise((r) => setTimeout(r));
      }
    });
    return () => {
      stopped = true;
    };
  }, []);
  return art;
}

function KindArt({ art, px }: { art?: CatalogArt; px: number }) {
  return (
    <span className="kind-art" aria-hidden>
      <span className="kind-page">{art && <PageThumb {...art.page} assets={[]} px={px} alt="" />}</span>
      <span className="kind-cover">{art && <PageThumb {...art.cover} assets={[]} px={px} alt="" />}</span>
    </span>
  );
}

/** Every kind of book, by its cover. Choosing one folds the shelf away and shows ideas for it. */
export function BookPicker({ chosen, onChoose, topic, onIdea }: { chosen: CatalogEntry | null; onChoose: (e: CatalogEntry | null) => void; topic: string; onIdea: (idea: Idea) => void }) {
  const art = useCatalogArt();
  if (chosen)
    return (
      <div className="picked">
        <KindArt art={art.get(chosen.id)} px={150} />
        <div className="stack" style={{ gap: 10 }}>
          <div className="row-between">
            <div>
              <h3 style={{ margin: 0 }}>{chosen.name}</h3>
              <p className="muted" style={{ margin: "2px 0 0", fontSize: 13 }}>
                {chosen.blurb}
              </p>
            </div>
            <button type="button" className="btn btn-sm" onClick={() => onChoose(null)}>
              Pick another kind
            </button>
          </div>
          <div className="chip-list" role="group" aria-label={`Ideas for a ${chosen.name.toLowerCase()}`}>
            {chosen.ideas.map((i) => (
              <button type="button" key={i.topic + i.audience} className="chip" aria-pressed={topic === i.topic} title={`For ${i.audience}`} onClick={() => onIdea(i)}>
                {i.topic}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  return (
    <div className="stack" style={{ gap: 20 }}>
      {CATALOG_GROUPS.map((g) => (
        <section key={g.id} aria-labelledby={`kinds-${g.id}`}>
          <h3 id={`kinds-${g.id}`} className="kind-group">
            {g.label}
          </h3>
          <div className="kind-grid">
            {CATALOG.filter((e) => e.group === g.id).map((e) => (
              <button type="button" key={e.id} className="kind-card" onClick={() => onChoose(e)}>
                <KindArt art={art.get(e.id)} px={110} />
                <strong>{e.name}</strong>
                <span>{e.blurb}</span>
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
