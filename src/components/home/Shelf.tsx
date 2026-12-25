"use client";

import { CATALOG, CATALOG_GROUPS, type CatalogEntry } from "@/lib/agent/catalog";
import { PALETTES } from "@/lib/cover/templates";
import { legibleOn, TEXT_CONTRAST } from "@/lib/util/color";

/** How tall (px) and thick (parts of the shelf) each book stands: uneven, like any shelf. */
const TALL = [204, 188, 212, 180, 208, 176, 196, 186, 172, 200, 182, 214, 190, 202, 218, 194, 184, 206, 198, 178];
const THICK = [1.25, 1.05, 1.15, 0.95, 1.35, 0.95, 0.9, 1.0, 0.85, 1.05, 0.9, 1.3, 1.2, 1.1, 1.45, 1.15, 0.95, 1.15, 1.0, 0.9];

/** Bands across a spine, in the cover's second color. */
const TRIMMINGS = [
  (c: string) => `linear-gradient(180deg, transparent 9px, ${c} 9px 14px, transparent 14px calc(100% - 14px), ${c} calc(100% - 14px) calc(100% - 9px), transparent calc(100% - 9px))`,
  (c: string) => `linear-gradient(180deg, transparent calc(100% - 20px), ${c} calc(100% - 20px))`,
  (c: string) => `linear-gradient(180deg, ${c} 12px, transparent 12px)`,
  () => "",
];

/** Every kind of book, spine out. The one being made is off the shelf, on the stage. */
export function Shelf({ chosen, onChoose }: { chosen: CatalogEntry; onChoose: (e: CatalogEntry) => void }) {
  return (
    <div className="shelf" role="group" aria-label="Kinds of book">
      {CATALOG_GROUPS.map((g) => {
        const books = CATALOG.filter((e) => e.group === g.id);
        return (
          <section key={g.id} className="shelf-part" aria-labelledby={`shelf-${g.id}`} style={{ ["--books" as string]: books.length }}>
            <div className="spines">
              {books.map((e) => {
                const n = CATALOG.indexOf(e);
                const p = PALETTES.find((x) => x.id === e.sample.palette)!;
                const tall = TALL[n % TALL.length];
                const two = e.name.length > 20;
                const size = Math.min(two ? 21 : 29, Math.floor((tall - 50) / (e.name.length * (two ? 0.27 : 0.41))));
                const trimming = TRIMMINGS[n % TRIMMINGS.length](p.accent);
                const style = { "--tall": `${tall}px`, "--thick": THICK[n % THICK.length], "--cover": p.bg, "--lettering": legibleOn(p.bg, p.fg, [p.accent], TEXT_CONTRAST), "--size": `${size}px`, ...(trimming ? { "--trimming": trimming } : {}) } as React.CSSProperties;
                return (
                  <button key={e.id} type="button" className="spine" style={style} aria-pressed={e.id === chosen.id} title={e.blurb} onClick={() => onChoose(e)}>
                    <span className="spine-body">
                      <span className={two ? "two-lines" : undefined}>{e.name}</span>
                    </span>
                  </button>
                );
              })}
            </div>
            <h2 id={`shelf-${g.id}`} className="shelf-label">
              {g.label}
            </h2>
          </section>
        );
      })}
    </div>
  );
}
