import { BRIGHT, drawing, type DrawOptions } from "@/lib/art/elements";
import { pack } from "@/lib/art/flowers";
import { gardenPage, mandala, patternNo } from "@/lib/art/ornate";
import { CRAYONS } from "@/lib/art/colors";
import { scenePage } from "@/lib/art/scene";
import { area, box as rounded, clip, fit, floor, put, rectClip, softStar, stroke, wave, type Art, type Shape } from "@/lib/art/shapes";
import { looksOf, planDrawings, settingOf, subjectsOf, type Theme } from "@/lib/art/themes";
import { createRng, randInt, shuffle } from "@/lib/generators/rng";
import { textWidth } from "@/lib/render/metrics";
import type { Box, CoverGeometry } from "@/lib/kdp/geometry";
import { rect, text } from "@/lib/schema/elements";
import type { Element, TextElement } from "@/lib/schema/project";
import { legibleOn, mixHex } from "@/lib/util/color";
import { pathIn, star } from "./decor";
import { backCover, balanceElement, estLines, face, fitFontSize, spineText } from "./layout";
import { lockup, type Lockup } from "./lockup";
import { JEWEL, pictureThemes, leads, stars } from "./picture";
import type { CoverInput } from "./templates";

/**
 * Covers made from the book's own drawings, colored in: a buyer sees exactly
 * the art they'll get. Titles sit on solid color or an opaque plate, never on
 * the art, so they stay readable at thumbnail size.
 */

type Design = (input: CoverInput, cg: CoverGeometry) => { background?: string; elements: Element[] };

const LH = 1.13;
const WHITE = "#ffffff";
const INK = "#2b2540";
const front = (cg: CoverGeometry): Box => ({ x: cg.front.x, y: 0, width: cg.width - cg.front.x, height: cg.height });
const seedOf = (input: CoverInput) => (input.seed ?? input.title.length) * 7919 + 17;
const themesFrom = (input: CoverInput): Theme[] => pictureThemes(input.picture, input.title);
const starsOf = (input: CoverInput) => stars(themesFrom(input), input.picture?.topic ?? input.title);
const leadsOf = (input: CoverInput) => leads(themesFrom(input), input.picture?.topic ?? input.title);

/** The title and subtitle, stacked from `y`, with the height they take. */
function heading(input: CoverInput, b: Box, o: { max: number; maxH: number; color: string; soft: string; family?: string }): { elements: Element[]; height: number; title: Lockup } {
  const title = lockup(input, { box: b, family: o.family ?? "Lilita One", bold: false, supportFamily: "Fredoka", max: o.max, maxH: o.maxH, color: o.color, supportColor: o.soft, supportScale: input.type?.supportUpper ? 0.4 : 0.6, supportMax: 66 });
  const elements: Element[] = [...title.elements];
  let height = title.height;
  if (input.subtitle) {
    const family = face(input, "support", "Fredoka");
    const size = fitFontSize(input.subtitle, family, b.width, 2, 17, 10, { bold: true });
    const h = estLines(input.subtitle, family, b.width, size) * size * LH * 1.15;
    elements.push(balanceElement(text({ x: b.x, y: b.y + height + 8, width: b.width, height: h, text: input.subtitle, fontFamily: family, bold: true, fontSize: size, lineHeight: 1.15, color: o.color, align: "center", name: "Subtitle" }) as TextElement));
    height += 8 + h;
  }
  return { elements, height, title };
}

/** The author on a pill at the foot of the front. */
function authorPill(input: CoverInput, cg: CoverGeometry, fill: string, color: string, dx = 0): Element[] {
  if (!input.author) return [];
  const f = cg.frontSafe;
  const family = face(input, "support", "Fredoka");
  const size = fitFontSize(input.author, family, f.width * 0.5, 1, 15, 8);
  const w = textWidth(input.author, family, true, size) * 1.04 + size * 2.4;
  const h = size * 2.1;
  const x = f.x + f.width / 2 - w / 2 + dx;
  const y = f.y + f.height - h - 2;
  return [
    rect({ x, y, width: w, height: h, fill, cornerRadius: h / 2, name: "Author plate" }),
    text({ x: x + 4, y: y + (h - size * LH) / 2, width: w - 8, height: size * LH, text: input.author, fontFamily: family, bold: true, fontSize: size, color, align: "center", lineHeight: 1, name: "Author" }),
  ];
}

/** A starburst with a short claim ("40 drawings") centered at cx, cy. */
function burst(input: CoverInput, cx: number, cy: number, r: number, fill: string): Element[] {
  if (!input.badge) return [];
  const family = face(input, "hero", "Lilita One");
  const color = legibleOn(fill, WHITE, [INK, "#0c0a12"], 4.5);
  const width = r * 1.32;
  // A number leads: "40" large, "drawings" under it.
  const [, count, rest] = /^(\d+\+?)\s+(.+)$/.exec(input.badge) ?? [undefined, "", input.badge];
  const line = (s: string, max: number, lines: number, name: string) => {
    const size = fitFontSize(s, family, width, lines, max, 7, { bold: false });
    return { h: estLines(s, family, width, size, { bold: false }) * size * LH, at: (y: number, h: number) => text({ x: cx - width / 2, y, width, height: h, text: s, fontFamily: family, bold: false, fontSize: size, color, align: "center", lineHeight: 1, name }) };
  };
  const parts = [...(count ? [line(count, r * 0.86, 1, "Badge number")] : []), line(rest.toUpperCase(), r * (count ? 0.36 : 0.5), count ? 1 : 3, "Badge text")];
  let y = cy - parts.reduce((n, q) => n + q.h, 0) / 2;
  return [
    pathIn({ x: cx - r, y: cy - r, width: r * 2, height: r * 2 }, star(r, r, r, r * 0.87, 18), { fill, stroke: color, strokeWidth: 1.6, name: "Starburst" }),
    ...parts.map((q) => {
      const el = q.at(y, q.h);
      y += q.h;
      return el;
    }),
  ];
}

const backAndSpine = (input: CoverInput, cg: CoverGeometry, color: string, spine: string) => [...backCover(cg, input, color, face(input, "body", "Inter")), ...spineText(cg, input, color, spine)];
const colored = (weight: number, over: Partial<DrawOptions> = {}): DrawOptions => ({ weight, colors: BRIGHT, line: INK, ...over });

/** The star of the book in its own world, popping out over a wavy title band. */
const storybook: Design = (input, cg) => {
  const p = input.palette;
  const f = cg.frontSafe;
  const b = front(cg);
  const rng = createRng(seedOf(input));
  const color = legibleOn(p.bg, p.fg, [p.accent]);
  const head = heading(input, { ...f, y: f.y + 6 }, { max: 110, maxH: f.height * 0.34, color, soft: legibleOn(p.bg, p.accent, [p.fg], 4.5) });
  const bandH = f.y + 6 + head.height + 26;
  const cast = leadsOf(input);
  const hero = cast[randInt(rng, 0, cast.length - 1)];
  const len = b.width / 5;
  const edge = (y: number, fill: string): Shape => ({ ...area(floor(wave(-10, b.width + 10, y, len, 9), -10), "sky", 0), color: fill });
  const top = (bandH - 10) / b.height;
  const art = scenePage(rng, b.width, b.height, hero.draw(), {
    setting: settingOf(hero.key, themesFrom(input)),
    busy: 0.75,
    frame: false,
    room: { x: 0.08, y: top, w: 0.84, h: 0.915 - top },
    behind: [edge(bandH + 13, mixHex(p.bg, p.fg, 0.16)), edge(bandH, p.bg)],
  });
  const r = Math.min(62, f.width * 0.15);
  return {
    background: p.bg,
    elements: [
      drawing(art, b, colored(3.2, { name: "Cover drawing" })),
      ...head.elements,
      ...burst(input, f.x + f.width - r + 2, f.y + f.height - r - 2, r, p.accent),
      ...authorPill(input, cg, WHITE, legibleOn(WHITE, p.bg, [p.fg, INK], 4.5)),
      ...backAndSpine(input, cg, p.fg, face(input, "support", "Fredoka")),
    ],
  };
};

const crayon = (color: string): Shape[] => {
  const c = { ...area(rounded(-15, -78, 30, 150, 4), "main"), color };
  const dark = mixHex(color, INK, 0.25);
  return [{ ...area("M-14 -78L-6 -112C-4 -117 4 -117 6 -112L14 -78Z", "main"), color }, c, { ...area(rounded(-15, -52, 30, 100, 0), "main"), color: mixHex(color, WHITE, 0.35) }, { ...area("M0 -26C12 -14 12 22 0 34C-12 22 -12 -14 0 -26Z", "main", 0), color: dark }, stroke("M-15 -58H15M-15 54H15", 0.7)];
};

/** One of the book's pages, half colored in, with the crayons still on it. */
const halfColored: Design = (input, cg) => {
  const p = input.palette;
  const f = cg.frontSafe;
  const seed = seedOf(input);
  const rng = createRng(seed);
  const themes = themesFrom(input);
  const detailed = input.picture?.detailed ?? false;
  const color = legibleOn(p.bg, p.fg, [p.accent]);
  const head = heading(input, { ...f, y: f.y + 4 }, { max: 104, maxH: f.height * 0.31, color, soft: legibleOn(p.bg, p.accent, [p.fg], 4.5) });
  const top = f.y + 4 + head.height + 22;
  const foot = input.author ? 44 : 16;
  const sheetH = f.y + f.height - foot - top;
  const sheetW = Math.min(f.width * 0.86, sheetH * 0.95);
  const sheet: Box = { x: f.x + (f.width - sheetW) / 2, y: top, width: sheetW, height: sheetH };
  const pad = 13;
  const inner: Box = { x: sheet.x + pad, y: sheet.y + pad, width: sheet.width - pad * 2, height: sheet.height - pad * 2 };
  let art: Art;
  if (detailed) art = planDrawings(themes, "detailed", 1, seed)[0].draw(inner.width, inner.height);
  else {
    const cast = leadsOf(input);
    const hero = cast.length ? cast[randInt(rng, 0, cast.length - 1)] : null;
    art = hero ? scenePage(rng, inner.width, inner.height, hero.draw(), { setting: settingOf(hero.key, themes), busy: 0.6 }) : planDrawings(themes, "kids", 1, seed)[0].draw(inner.width, inner.height);
  }
  const [w, h] = [art.w, art.h];
  const lean = w * 0.09;
  const left = { ...art, shapes: clip(art.shapes, [[0, 0], [w / 2 + lean, 0], [w / 2 - lean, h], [0, h]]) };
  const weight = detailed ? 1.5 : 2.6;
  const rotation = -2;
  const place = (el: Element): Element => ({ ...el, rotation }) as Element;
  // Both halves are placed on the whole page, so the picture lines up.
  const full = drawing(art, inner, colored(weight, { name: "Colored half", ...(detailed ? { colors: JEWEL } : {}) }));
  const plain = drawing(left, inner, { weight, line: INK, name: "Line art half" });
  const inks = shuffle(rng, [CRAYONS.Red, CRAYONS.Yellow, CRAYONS.Blue, CRAYONS.Green, CRAYONS.Purple, CRAYONS.Orange]);
  const k = (sheetH * 0.36) / 200;
  const crayons: Shape[] = [...put(crayon(inks[0]), 62, 130, 1, -24), ...put(crayon(inks[1]), 108, 118, 1, -4), ...put(crayon(inks[2]), 150, 134, 1, 19)];
  const r = Math.min(58, f.width * 0.145);
  return {
    background: p.bg,
    elements: [
      rect({ ...sheet, x: sheet.x + 7, y: sheet.y + 8, fill: mixHex(p.bg, "#000000", 0.28), cornerRadius: 5, rotation, name: "Page shadow" }),
      rect({ ...sheet, fill: WHITE, cornerRadius: 5, rotation, name: "Page" }),
      place(full),
      place(plain),
      drawing({ w: 212, h: 212, shapes: crayons }, { x: f.x + f.width - 200 * k, y: sheet.y + sheet.height - 176 * k, width: 212 * k, height: 212 * k }, colored(2.4, { name: "Crayons" })),
      ...head.elements,
      ...burst(input, sheet.x + 12, sheet.y + sheet.height - r * 0.7, r, p.accent),
      ...authorPill(input, cg, color, legibleOn(color, p.bg, [WHITE, INK], 4.5)),
      ...backAndSpine(input, cg, p.fg, face(input, "support", "Fredoka")),
    ],
  };
};

/** Everyone in the book as stickers around the title. */
const stickers: Design = (input, cg) => {
  const p = input.palette;
  const f = cg.frontSafe;
  const b = front(cg);
  const rng = createRng(seedOf(input));
  const color = legibleOn(p.bg, p.fg, [p.accent]);
  const head = heading(input, { x: f.x + 6, y: 0, width: f.width - 12, height: 0 }, { max: 104, maxH: f.height * 0.36, color, soft: legibleOn(p.bg, p.accent, [p.fg], 4.5) });
  const y0 = f.y + (f.height - head.height) * 0.46;
  for (const el of head.elements) el.y += y0;
  const keep = { x0: 0, x1: b.width, y0: y0 - 6, y1: y0 + head.height + 8 };
  const authorTop = f.y + f.height - 40;
  const mid = f.x - b.x + f.width / 2;
  const clear = (x: number, y: number, r: number) => {
    const gap = (q: { x0: number; x1: number; y0: number; y1: number }) => Math.hypot(Math.max(q.x0 - x, 0, x - q.x1), Math.max(q.y0 - y, 0, y - q.y1)) >= r;
    return x - r * 0.95 > 4 && gap(keep) && (!input.author || gap({ x0: mid - f.width * 0.28, x1: mid + f.width * 0.28, y0: authorTop, y1: b.height }));
  };
  const u = Math.min(y0, b.height - keep.y1);
  const discs = pack(rng, b.width, b.height, [{ r: u * 0.35, n: 7 }, { r: u * 0.27, n: 12 }, { r: u * 0.2, n: 24 }, { r: u * 0.14, n: 24 }], { gap: 1, bleed: u * 0.12, inside: clear });
  const subjects = subjectsOf(themesFrom(input));
  const cast = [...starsOf(input).slice(0, 3), ...shuffle(rng, subjects.flatMap((s) => looksOf(s.key).slice(0, 1)))];
  const seen = new Set<string>();
  const order = cast.filter((s) => !seen.has(s.key.split(":")[0]) && seen.add(s.key.split(":")[0]));
  const shapes = discs.sort((a, c) => c.r - a.r).flatMap((d, i) => fit(put(order[i % order.length].draw(), 0, 0, 1, randInt(rng, -8, 8)), d.x - d.r, d.y - d.r, d.r * 2, d.r * 2));
  const paper = shapes.filter((s) => s.fill !== "none" || s.w > 1).map((s): Shape => ({ ...s, fill: s.fill === "none" ? "none" : "paper", color: WHITE, w: 1 }));
  const dots = pack(rng, b.width, b.height, [{ r: 5, n: 40 }, { r: 3, n: 50 }], { gap: 8, taken: discs, inside: (x, y, r) => clear(x, y, r + 6) });
  const tint = [p.accent, mixHex(p.bg, p.fg, 0.35), mixHex(p.accent, p.bg, 0.4)];
  const r = Math.min(58, f.width * 0.145);
  const cut = (list: Shape[]) => clip(list, rectClip(0, 0, b.width, b.height));
  return {
    background: p.bg,
    elements: [
      drawing({ w: b.width, h: b.height, shapes: dots.map((d, i): Shape => ({ ...area(softStar(d.x, d.y, d.r * 1.4, i * 23), "sun", 0), color: tint[i % 3] })) }, b, colored(1, { name: "Confetti" })),
      drawing({ w: b.width, h: b.height, shapes: cut(paper) }, b, { weight: 13, line: WHITE, name: "Sticker edges" }),
      drawing({ w: b.width, h: b.height, shapes: cut(shapes) }, b, colored(2, { name: "Stickers" })),
      ...head.elements,
      ...burst(input, f.x + f.width - r, f.y + f.height - r, r, p.accent),
      ...authorPill(input, cg, WHITE, legibleOn(WHITE, p.bg, [p.fg, INK], 4.5)),
      ...backAndSpine(input, cg, p.fg, face(input, "support", "Fredoka")),
    ],
  };
};

const ornateArt = (input: CoverInput, w: number, h: number): Art => {
  const seed = seedOf(input);
  const themes = themesFrom(input);
  const kinds = themes.flatMap((t) => t.ornate ?? []);
  if (kinds.includes("pattern")) return patternNo(seed % 11, createRng(seed), w, h, 0.45);
  return gardenPage(createRng(seed), w, h, 0.3);
};

/** A field of the book's ornament in color behind a quiet title plate. */
const inBloom: Design = (input, cg) => {
  const p = input.palette;
  const f = cg.frontSafe;
  const b = front(cg);
  const plateW = f.width - 40;
  const px = f.x + 20;
  const color = legibleOn(p.bg, p.fg, [p.accent]);
  const head = heading(input, { x: px + 24, y: 0, width: plateW - 48, height: 0 }, { max: 72, maxH: f.height * 0.36, color, soft: legibleOn(p.bg, p.accent, [p.fg], 4.5), family: "Abril Fatface" });
  const plateH = head.height + 64;
  const py = f.y + f.height * 0.44 - plateH / 2;
  for (const el of head.elements) el.y += py + 32;
  const r = Math.min(54, f.width * 0.135);
  return {
    background: p.bg,
    elements: [
      drawing(ornateArt(input, b.width, b.height), b, { weight: 1.5, colors: JEWEL, line: mixHex(INK, p.bg, 0.2), name: "Cover drawing" }),
      rect({ x: px, y: py, width: plateW, height: plateH, fill: p.bg, stroke: p.accent, strokeWidth: 3, cornerRadius: 10, name: "Title plate" }),
      rect({ x: px + 8, y: py + 8, width: plateW - 16, height: plateH - 16, fill: null, stroke: p.accent, strokeWidth: 0.9, cornerRadius: 6, name: "Plate rule" }),
      ...head.elements,
      ...burst(input, px + plateW - r * 0.55, py + plateH + r * 0.1, r, p.accent),
      ...authorPill(input, cg, p.bg, legibleOn(p.bg, p.fg, [WHITE, INK], 4.5)),
      ...backAndSpine(input, cg, p.fg, face(input, "support", "Raleway")),
    ],
  };
};

/** One large mandala or framed animal glowing on a deep background. */
const centerpiece: Design = (input, cg) => {
  const p = input.palette;
  const f = cg.frontSafe;
  const b = front(cg);
  const seed = seedOf(input);
  const themes = themesFrom(input);
  const color = legibleOn(p.bg, p.fg, [p.accent]);
  const head = heading(input, { ...f, x: f.x + 6, width: f.width - 12, y: f.y + 8 }, { max: 92, maxH: f.height * 0.31, color, soft: legibleOn(p.bg, p.accent, [p.fg], 4.5), family: "Abril Fatface" });
  const top = f.y + 8 + head.height + 18;
  const R = Math.min(b.width * 0.52, (b.height - top) * 0.62);
  const subject = themes.some((t) => t.critters?.length || t.objects?.length) ? starsOf(input)[0] : null;
  const shapes = put(mandala(createRng(seed), R, 0.55), b.width / 2, top + R);
  if (subject) {
    const k = R * 0.98;
    shapes.push({ ...area(rounded(b.width / 2 - k / 2 - 6, top + R - k / 2 - 6, k + 12, k + 12, k / 2 + 6), "light", 1.2), color: WHITE }, ...fit(subject.draw(), b.width / 2 - k * 0.38, top + R - k * 0.38, k * 0.76, k * 0.76));
  }
  const r = Math.min(54, f.width * 0.135);
  return {
    background: p.bg,
    elements: [
      drawing({ w: b.width, h: b.height, shapes: clip(shapes, rectClip(0, 0, b.width, b.height)) }, b, { weight: 1.5, colors: JEWEL, line: INK, name: "Cover drawing" }),
      ...head.elements,
      ...burst(input, f.x + f.width - r, f.y + f.height - r, r, p.accent),
      ...authorPill(input, cg, p.bg, legibleOn(p.bg, p.fg, [WHITE, INK], 4.5)),
      ...backAndSpine(input, cg, p.fg, face(input, "support", "Raleway")),
    ],
  };
};

export const PICTURE_DESIGNS: Record<string, Design> = {
  storybook,
  "half-colored": halfColored,
  stickers,
  "in-bloom": inBloom,
  centerpiece,
};
