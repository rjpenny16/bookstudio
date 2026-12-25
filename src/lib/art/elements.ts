import type { Box } from "@/lib/kdp/geometry";
import { path } from "@/lib/schema/elements";
import type { PathElement, PathLayer } from "@/lib/schema/project";
import { boundsOf, overlaps, toD, type Bounds } from "./path";
import type { Art, Shape, Tone } from "./shapes";

/** Turning drawings into page elements: black line art inside the book, the same art colored in on the cover. */

export type ToneColors = Record<Tone, string>;

export interface DrawOptions {
  /** Main line weight in points on the page. */
  weight: number;
  /** Colors for each tone; without it the drawing is black line art on white. */
  colors?: ToneColors;
  line?: string;
  /** Paper color for line art. */
  paper?: string;
  name?: string;
}

interface Bucket {
  layer: PathLayer;
  key: string;
  bounds: Bounds[];
}

/**
 * Draw shapes in order with as few layers as possible: a shape joins an
 * earlier layer of the same look when nothing drawn since then touches it.
 */
export function layersOf(shapes: Shape[], opts: DrawOptions, scale = 1): PathLayer[] {
  const { weight, colors, line = "#000000", paper = "#ffffff" } = opts;
  const out: Bucket[] = [];
  for (const s of shapes) {
    const width = Math.round((s.w * weight * 100) / scale) / 100;
    const fill = s.fill === "ink" ? line : s.fill === "paper" ? (colors ? (s.color ?? colors[s.tone]) : paper) : undefined;
    const layer: PathLayer = { d: "", ...(fill ? { fill } : {}), ...(width > 0 ? { stroke: line, strokeWidth: width } : {}) };
    if (!layer.fill && !layer.stroke) continue;
    const key = `${layer.fill}|${layer.strokeWidth ?? 0}`;
    const b = boundsOf(s.g);
    const pad = width / 2 + 0.2;
    let at = -1;
    for (let i = out.length - 1; i >= 0; i--) {
      const hit = out[i].bounds.some((k) => overlaps(k, b, pad * 2));
      // Lines may share a layer with lines they cross; filled shapes may not.
      if (out[i].key === key && (!hit || !layer.fill)) at = i;
      if (hit) break;
    }
    if (at < 0) {
      out.push({ layer, key, bounds: [] });
      at = out.length - 1;
    }
    out[at].layer.d += toD(s.g);
    out[at].bounds.push(b);
  }
  return out.map((b) => b.layer);
}

/** Place a drawing in a box on the page (keeping its proportions, centered) as one element. */
export function drawing(art: Art, box: Box, opts: DrawOptions): PathElement {
  const s = Math.min(box.width / art.w, box.height / art.h);
  const width = art.w * s;
  const height = art.h * s;
  return path({
    x: box.x + (box.width - width) / 2,
    y: box.y + (box.height - height) / 2,
    width,
    height,
    d: "",
    viewBoxW: art.w,
    viewBoxH: art.h,
    fill: null,
    stroke: null,
    strokeWidth: 0,
    layers: layersOf(art.shapes, opts, s),
    name: opts.name ?? "Drawing",
  });
}

/** Friendly crayon-box colors for coloring in a drawing on a cover. */
export const BRIGHT: ToneColors = {
  main: "#f6b26b", light: "#fff1dc", accent: "#ef6f6c", accent2: "#4fb3bf", dark: "#6b5b73", petal: "#f48fb1", petal2: "#ffcf5c", center: "#f7a93b", leaf: "#7cc47f", stem: "#4f9d5d",
  sky: "#bfe6fb", ground: "#b7dd84", water: "#7fc9ec", wood: "#c08b5c", sun: "#ffd54a", white: "#ffffff", blush: "#f9b9bd", metal: "#c9d3dd", glass: "#dff3fd",
};
/** Softer, grown-up colors. */
export const MUTED: ToneColors = {
  main: "#d9a273", light: "#f6ead9", accent: "#c8625a", accent2: "#5b8e8b", dark: "#4a4458", petal: "#dc8794", petal2: "#e9b872", center: "#d79a3f", leaf: "#7f9f78", stem: "#567a57",
  sky: "#cfdfe4", ground: "#b9c59a", water: "#8fb3c0", wood: "#a27c5a", sun: "#ecc161", white: "#fffdf8", blush: "#eab7ad", metal: "#bdc4c9", glass: "#dbe8ea",
};
