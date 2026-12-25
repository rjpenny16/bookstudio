import { generatePages } from "@/lib/generators/pages";
import { interiorStyle } from "@/lib/generators/style";
import { coverGeometry, interiorGeometry } from "@/lib/kdp/geometry";
import { GENRES } from "@/lib/cover/genres";
import { configMotif } from "@/lib/cover/inside";
import { buildCover, PALETTES } from "@/lib/cover/templates";
import type { Element } from "@/lib/schema/project";
import { paperbackSpec } from "@/lib/schema/spec";
import type { CatalogEntry } from "./catalog";

export interface CatalogArt {
  cover: { elements: Element[]; background: string; originX: number; originY: number; widthPt: number; heightPt: number };
  page: { elements: Element[]; widthPt: number; heightPt: number };
}

/** A sample cover and page for a kind of book, made by the same code that makes the book. */
export function catalogArt(entry: CatalogEntry): CatalogArt {
  const s = entry.sample;
  const spec = paperbackSpec("8.5x11", { bleed: false, paper: "white", ink: "black" });
  const cg = coverGeometry(spec, 100);
  const ig = interiorGeometry(spec, 100);
  const genre = GENRES[s.genre];
  const cover = buildCover(
    s.template,
    {
      title: s.title,
      subtitle: s.subtitle,
      author: "",
      backText: "",
      palette: PALETTES.find((p) => p.id === s.palette) ?? PALETTES[0],
      badge: s.badge,
      type: genre.type,
      seed: 7,
      motif: configMotif(s.coverPuzzle ?? s.page),
      ...(s.themes ? { picture: { themes: s.themes, detailed: !!s.detailed, topic: s.title } } : {}),
    },
    cg,
  );
  const [page] = generatePages(s.page, { spec, style: interiorStyle({ genre: s.genre }), pageCountHint: 100 });
  return {
    cover: { elements: cover.elements, background: cover.background, originX: -cg.front.x, originY: -cg.front.y, widthPt: cg.trimW, heightPt: cg.trimH },
    page: { elements: page.elements, widthPt: ig.pageW, heightPt: ig.pageH },
  };
}
