import { PALETTES } from "@/lib/cover/templates";
import type { Cover } from "@/lib/schema/project";
import { contrastRatio, fromOklch, parseHex, toOklch } from "@/lib/util/color";

/**
 * The studio is colored by the book in it: a bright `stage` and a deep `ink`
 * that read on each other. Light mode puts ink on the stage and dark mode
 * the stage color on ink; globals.css makes every other color from the two.
 */
export interface Dye {
  stage: string;
  ink: string;
}

/** Before there is a book, and for covers with no color of their own. */
export const BRAND_DYE: Dye = { stage: "#ffd43b", ink: "#053d49" };

/** Picked by eye for each kind of book (catalog id), so its sample cover stands out on its stage. */
export const KIND_DYES: Record<string, Dye> = {
  "kids-coloring": BRAND_DYE,
  "bold-easy": { stage: "#c5a9f2", ink: "#2c1a50" },
  "detailed-coloring": { stage: "#f7ab62", ink: "#3d1e3f" },
  "color-by-number": { stage: "#ff94b8", ink: "#2b1f55" },
  activity: { stage: "#a9e66b", ink: "#35136b" },
  tracing: { stage: "#ffa05c", ink: "#0c2d48" },
  "dot-to-dot": { stage: "#8be0ab", ink: "#0d4220" },
  "kids-mazes": { stage: "#ffb5cf", ink: "#70082f" },
  "i-spy": { stage: "#7fd1f7", ink: "#0f2f4d" },
  "how-to-draw": { stage: "#aa9df7", ink: "#1f1546" },
  scissors: { stage: "#ff9079", ink: "#07333c" },
  "word-search": { stage: "#a4bcff", ink: "#12286b" },
  sudoku: { stage: "#62d3f5", ink: "#08384d" },
  crossword: { stage: "#fa7a6c", ink: "#2b0709" },
  variety: { stage: "#fdb448", ink: "#14213d" },
  mystery: { stage: "#bcc3da", ink: "#292b42" },
  journal: { stage: "#bccd8c", ink: "#2c3516" },
  planner: { stage: "#efa07a", ink: "#43200f" },
  "log-book": { stage: "#97d8b5", ink: "#143528" },
  notebook: { stage: "#b9d1bc", ink: "#1f352b" },
};

/** Too grey to call a color. */
const GREY = 0.04;

/** The main color of a cover, as a pair: its background, or its accent when the background is pale or grey. */
export function coverDye(cover: Pick<Cover, "background" | "paletteId" | "palette">): Dye {
  const palette = cover.palette ?? PALETTES.find((p) => p.id === cover.paletteId);
  const main = [cover.background, palette?.accent].map((c) => (c ? toOklch(c) : null)).find((c) => c && c[1] >= GREY);
  if (!main) return BRAND_DYE;
  const [, chroma, hue] = main;
  const ink = fromOklch([0.31, Math.min(chroma, 0.09), hue]);
  let light = 0.83;
  let stage = fromOklch([light, Math.min(0.15, Math.max(0.1, chroma)), hue]);
  while ((contrastRatio(stage, ink) ?? 21) < 6 && light < 0.95) stage = fromOklch([(light += 0.02), Math.min(0.12, Math.max(0.08, chroma)), hue]);
  return { stage, ink };
}

/** Whether something read back from storage is a pair of colors. */
export const isDye = (d: unknown): d is Dye => !!d && typeof d === "object" && [(d as Dye).stage, (d as Dye).ink].every((c) => typeof c === "string" && parseHex(c) !== null);

/** Where the color last used is remembered, so pages without a book of their own keep it. */
export const DYE_KEY = "bookstudio:dye";

/** Runs before the first paint, so a page never flashes the default color. */
export const DYE_SCRIPT = `try{var d=JSON.parse(localStorage.getItem("${DYE_KEY}")||"null"),h=/^#[0-9a-f]{6}$/i;if(d&&h.test(d.stage)&&h.test(d.ink)){var s=document.documentElement.style;s.setProperty("--dye",d.stage);s.setProperty("--dye-ink",d.ink)}}catch(e){}`;
