"use client";

import { useEffect, useState } from "react";
import type { CatalogEntry } from "@/lib/agent/catalog";
import type { CatalogArt } from "@/lib/agent/catalogArt";
import { PALETTES } from "@/lib/cover/templates";
import { PageThumb } from "@/components/workspace/PageThumb";

/** Sample covers and pages already drawn this visit. */
const drawn = new Map<string, CatalogArt>();

function useCatalogArt(entry: CatalogEntry): CatalogArt | undefined {
  const [, redraw] = useState(0);
  const id = entry.id;
  useEffect(() => {
    if (drawn.has(id)) return;
    let stopped = false;
    void import("@/lib/agent/catalogArt").then(({ catalogArt }) => {
      if (!drawn.has(id)) drawn.set(id, catalogArt(entry));
      if (!stopped) redraw((n) => n + 1);
    });
    return () => {
      stopped = true;
    };
  }, [id, entry]);
  return drawn.get(id);
}

/** The kind of book being made, off the shelf: its cover and a page from inside, drawn by the code that makes the book. */
export function StageBook({ entry }: { entry: CatalogEntry }) {
  const art = useCatalogArt(entry);
  const palette = PALETTES.find((p) => p.id === entry.sample.palette);
  return (
    // Keyed by the kind, so each book comes off the shelf anew.
    <div className="book" key={entry.id} style={{ ["--cover" as string]: palette?.bg }} role="img" aria-label={`Sample cover and page: ${entry.sample.title}`}>
      <div className="book-page" aria-hidden>
        {art && <PageThumb {...art.page} assets={[]} px={360} alt="" />}
      </div>
      <div className="book-turn" aria-hidden>
        <div className="book-spine" />
        <div className="book-cover">{art && <PageThumb {...art.cover} assets={[]} px={400} alt="" />}</div>
      </div>
    </div>
  );
}
