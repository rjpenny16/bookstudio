import type { Box } from "@/lib/kdp/geometry";
import { line, path, text } from "@/lib/schema/elements";
import type { ArtifactProvenance, Asset, Element, Page } from "@/lib/schema/project";
import { measureLines, textWidth } from "@/lib/render/metrics";
import { textBlockHeight } from "@/lib/render/textLayout";
import { newId } from "@/lib/util/ids";
import { ornament, type InteriorStyle } from "./style";

/** Building blocks every page generator uses: the page, its headings and its labels. */

export const INK = "#111111";
export const RULE = "#8c8c8c";
export const LIGHT = "#bdbdbd";
export const SANS = "Inter";

export interface Ctx {
  box: Box;
  style: InteriorStyle;
  trimW: number;
  trimH: number;
  prov: ArtifactProvenance;
  assets: Map<string, Asset>;
}

export function tag<T extends Element>(ctx: Ctx, el: T, prov?: ArtifactProvenance): T {
  return { ...el, provenance: prov ?? ctx.prov };
}

export function page(ctx: Ctx, kind: string, elements: Element[], extra: Partial<Page> = {}): Page {
  return { id: newId("pg"), elements: elements.map((e) => (e.provenance ? e : tag(ctx, e))), generator: { kind }, ...extra };
}

/** Largest size up to `max` at which `s` fits `width` in at most `lines` lines (never below `min`). */
export function fitSize(s: string, family: string, bold: boolean, max: number, min: number, width: number, lines: number): number {
  for (let size = max; size > min; size -= 1) if (measureLines(s, family, bold, size, width).length <= lines) return size;
  return min;
}

/** A centered page heading in the style's heading face; returns the element and the height it takes. */
export function headingBlock(ctx: Ctx, s: string, y: number, size = ctx.style.sizes.pageTitle): { el: Element; height: number } {
  const { family, bold } = ctx.style.heading;
  const fs = fitSize(s, family, bold, size, Math.min(size, 12), ctx.box.width, 2);
  const n = measureLines(s, family, bold, fs, ctx.box.width).length;
  const height = textBlockHeight(n, fs, 1.1);
  return { el: text({ x: ctx.box.x, y, width: ctx.box.width, text: s, fontSize: fs, bold, fontFamily: family, align: "center", color: INK, height, lineHeight: 1.1 }), height };
}

export function heading(ctx: Ctx, s: string, y: number, size = ctx.style.sizes.pageTitle): Element {
  return headingBlock(ctx, s, y, size).el;
}

export function labelLine(ctx: Ctx, label: string, x: number, y: number, width: number, size = ctx.style.sizes.small): Element[] {
  const family = ctx.style.label;
  const w = textWidth(label, family, false, size) + 6;
  return [
    text({ x, y: y - size * 1.1, width: Math.max(w, Math.min(width, w + 20)), text: label, fontSize: size, fontFamily: family, color: INK, height: size * 1.13 }),
    line({ x: x + w, y, width: width - w, height: 0, stroke: RULE, strokeWidth: 0.6 }),
  ];
}

/** The style's ornament, `width` wide and centered on `cx`, top at `y`. Returns the elements and their height. */
export function ornamentElements(ctx: Ctx, cx: number, y: number, width: number, color = INK): { els: Element[]; height: number } {
  const parts = ornament(ctx.style.ornament);
  const sc = width / parts[0].w;
  const els = parts.map((o) =>
    path({ x: cx - width / 2, y, width: o.w * sc, height: o.h * sc, viewBoxW: o.w, viewBoxH: o.h, d: o.d, fill: o.fill ? color : null, stroke: o.fill ? null : color, strokeWidth: o.strokeWidth * sc, name: "Ornament" }),
  );
  return { els, height: parts[0].h * sc };
}

export function cellText(x: number, y: number, size: number, s: string, fontSize: number, opts: { bold?: boolean; color?: string; family?: string } = {}): Element {
  return text({
    x,
    y: y + (size - fontSize * 1.13) / 2 + fontSize * 0.04,
    width: size,
    height: fontSize * 1.13,
    text: s,
    fontSize,
    bold: opts.bold ?? false,
    align: "center",
    color: opts.color ?? INK,
    fontFamily: opts.family ?? SANS,
    lineHeight: 1,
  });
}
