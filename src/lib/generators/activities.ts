import { CRAYONS, crayonOf, type Crayon } from "@/lib/art/colors";
import { drawing } from "@/lib/art/elements";
import { flower, pack } from "@/lib/art/flowers";
import { dashes, descends, strokesOf, widthOf, writable } from "@/lib/art/letters";
import { boundsOf, geo, place, polyGeo, toD, type Geo, type Pt } from "@/lib/art/path";
import { fromOutline, outline, pickDots, rasterize, regions, visible } from "@/lib/art/raster";
import { scenePage } from "@/lib/art/scene";
import { area, box as boxGeo, fit, heart, ink, open, oval, poly, put, softStar, star, stroke, wave, type Shape } from "@/lib/art/shapes";
import { bouquetPage, mandalaPage } from "@/lib/art/ornate";
import { capacity, cast, castOnTheme, isSubject, planDrawings, settingOf, STYLES, subjectOf, subjectsOf, themesOf, type ColoringStyle, type Subject } from "@/lib/art/themes";
import type { Box } from "@/lib/kdp/geometry";
import { path, rect, text } from "@/lib/schema/elements";
import type { Element, Page } from "@/lib/schema/project";
import { textWidth } from "@/lib/render/metrics";
import { inToPt } from "@/lib/util/ids";
import { fitSize, headingBlock, INK, LIGHT, page, type Ctx } from "./layout";
import type { PuzzleCommon } from "./pages";
import { createRng, randInt, shuffle } from "./rng";

/**
 * Coloring pages and picture activities, all drawn from the built-in art: dot
 * to dot, color by number, I spy, spot the difference, shadow matching, how to
 * draw, tracing and scissor practice. Everything follows from the seed, so a
 * section can be regenerated and its answer key always matches.
 */

type Level = "easy" | "medium" | "hard";
interface Pictures {
  /** Theme ids from the art library ("ocean", "farm"). */
  themes: string[];
  count: number;
  /** The subject to open with, so the first page is what the title promises. */
  star?: string;
}

export type TraceSet = "lines" | "shapes" | "letters" | "numbers" | "words";

export type ActivityConfig =
  | ({ kind: "coloring-pages"; style: ColoringStyle; blankBacks: boolean; seed: number } & Pictures)
  | ({ kind: "dot-to-dot"; difficulty: Level } & Pictures & PuzzleCommon)
  | ({ kind: "color-by-number"; difficulty: Level; blankBacks: boolean; seed: number; startNumber?: number } & Pictures)
  | ({ kind: "i-spy"; difficulty: Level } & Pictures & PuzzleCommon)
  | ({ kind: "spot-difference"; difficulty: Level } & Pictures & PuzzleCommon)
  | ({ kind: "shadow-match"; difficulty: Level } & Pictures & PuzzleCommon)
  /** Two pages each: the steps, then a page to draw on. */
  | ({ kind: "how-to-draw"; seed: number } & Pictures)
  | ({ kind: "tracing"; what: TraceSet; seed: number } & Pictures)
  | ({ kind: "scissors"; blankBacks: boolean; seed: number } & Pictures);

export type ActivityKind = ActivityConfig["kind"];
type Cfg<K extends ActivityKind> = Extract<ActivityConfig, { kind: K }>;

/** Activities with an answer key at the back. */
export const KEYED: ActivityKind[] = ["dot-to-dot", "i-spy", "spot-difference", "shadow-match"];
export const isKeyed = (kind: string) => (KEYED as string[]).includes(kind);

/** Answers per page in the key. */
const PER_KEY: Partial<Record<ActivityKind, number>> = { "dot-to-dot": 9, "i-spy": 6, "spot-difference": 6, "shadow-match": 12 };

/* --------------------------------- counts --------------------------------- */

/** How many different pages each tracing set has. Letters also come as 52: capitals and small letters on their own pages. */
export const TRACE_MAX: Record<TraceSet, number> = { lines: 12, shapes: 12, letters: 52, numbers: 20, words: 60 };

/** Most items a config can make without repeating itself. */
export function activityMax(cfg: ActivityConfig): number {
  switch (cfg.kind) {
    case "coloring-pages":
      return capacity(themesOf(cfg.themes), cfg.style);
    case "tracing":
      return TRACE_MAX[cfg.what];
    case "i-spy":
    case "spot-difference":
      return 60;
    case "shadow-match":
      return 40;
    default:
      return 120;
  }
}

/**
 * Most items a config can make before it borrows subjects from other themes:
 * a space book has about a dozen things to join up dot to dot, and after that
 * come koalas.
 */
export function activityOnTheme(cfg: ActivityConfig): number {
  const skip = { "dot-to-dot": NO_DOTS, "how-to-draw": NO_DRAW }[cfg.kind as string];
  return cfg.kind === "dot-to-dot" || cfg.kind === "how-to-draw" || cfg.kind === "color-by-number" ? Math.min(activityMax(cfg), castOnTheme(themesOf(cfg.themes), skip)) : activityMax(cfg);
}

/** Items a config actually makes. */
export const activityCount = (cfg: ActivityConfig): number => Math.max(0, Math.min(Math.round(cfg.count), activityMax(cfg)));

/** Pages of activities and of answer keys. */
export function activityPages(cfg: ActivityConfig): { pages: number; keys: number } {
  const n = activityCount(cfg);
  const per = PER_KEY[cfg.kind];
  const each = cfg.kind === "how-to-draw" || ("blankBacks" in cfg && cfg.blankBacks) ? 2 : 1;
  return { pages: n * each, keys: per ? Math.ceil(n / per) : 0 };
}

/* --------------------------------- helpers -------------------------------- */

/** The page box plus the strip kept for page numbers: these pages carry none. */
const full = (ctx: Ctx): Box => ({ ...ctx.box, height: ctx.box.height + inToPt(0.3) });

const blankBack = (ctx: Ctx) => page(ctx, "blank", [], { hideNumber: true, label: "Blank back" });

/** Title and one line of instructions; returns where the activity can start. */
function top(ctx: Ctx, title: string, note: string): { els: Element[]; y: number } {
  const b = ctx.box;
  const head = headingBlock(ctx, title, b.y);
  const size = fitSize(note, ctx.style.label, false, ctx.style.sizes.body, ctx.style.sizes.small, b.width, 1);
  const y = b.y + head.height + 5;
  return {
    els: [head.el, text({ x: b.x, y, width: b.width, height: size * 1.2, text: note, fontSize: size, fontFamily: ctx.style.label, align: "center", color: "#333333", name: "Instructions" })],
    y: y + size * 1.2 + 14,
  };
}

const label = (ctx: Ctx, s: string, x: number, y: number, width: number, size: number, opts: { bold?: boolean; align?: "left" | "center" | "right"; color?: string } = {}): Element =>
  text({ x, y, width, height: size * 1.2, text: s, fontSize: size, bold: opts.bold ?? false, align: opts.align ?? "left", fontFamily: ctx.style.label, color: opts.color ?? INK });

/** Answer key pages: `per` numbered cells to a page. */
function keyPages(ctx: Ctx, kind: ActivityKind, n: number, name: (i: number) => string, cell: (i: number, box: Box) => Element[]): Page[] {
  const per = PER_KEY[kind]!;
  const cols = per === 9 ? 3 : 2;
  const rows = per / cols;
  const b = ctx.box;
  const ks = ctx.style.sizes.key;
  const gap = 14;
  const cw = (b.width - gap * (cols - 1)) / cols;
  const ch = (b.height - gap * (rows - 1)) / rows;
  return Array.from({ length: Math.ceil(n / per) }, (_, p) => {
    const els: Element[] = [];
    for (let k = 0; k < per && p * per + k < n; k++) {
      const x = b.x + (k % cols) * (cw + gap);
      const y = b.y + Math.floor(k / cols) * (ch + gap);
      const s = name(p * per + k);
      els.push(label(ctx, s, x, y, cw, fitSize(s, ctx.style.label, true, ks + 1, 6, cw, 1), { bold: true }));
      els.push(...cell(p * per + k, { x, y: y + ks * 1.6, width: cw, height: ch - ks * 1.6 }));
    }
    return page(ctx, `${kind}-solutions`, els);
  });
}

/* -------------------------------- coloring -------------------------------- */

function coloringPages(ctx: Ctx, cfg: Cfg<"coloring-pages">): Page[] {
  const st = STYLES[cfg.style];
  const b = full(ctx);
  return planDrawings(themesOf(cfg.themes), cfg.style, activityCount(cfg), cfg.seed, cfg.star).flatMap((plan) => {
    const els: Element[] = [];
    const room = { ...b };
    if (plan.word) {
      // The word is drawn hollow, so it can be colored too.
      const size = fitSize(plan.word, ctx.style.heading.family, true, 54, 24, b.width, 1);
      room.height -= size * 1.5;
      els.push(text({ x: b.x, y: b.y + b.height - size * 1.25, width: b.width, height: size * 1.2, text: plan.word, fontSize: size, bold: true, fontFamily: ctx.style.heading.family, align: "center", color: "#ffffff", strokeColor: "#000000", strokeWidth: 2.2, name: "Word to color" }));
    }
    els.unshift(drawing(plan.draw(room.width, room.height), room, { weight: st.weight, name: plan.title }));
    const p = page(ctx, "coloring-pages", els, { hideNumber: true, label: plan.title, generator: { kind: "coloring-pages", seed: cfg.seed, params: { style: cfg.style, drawing: plan.key } } });
    return cfg.blankBacks ? [p, blankBack(ctx)] : [p];
  });
}

/** The pictures of one section. Sections that share a seed and number on from each other also share one run of pictures, so none comes back. */
const run = (cfg: { themes: string[]; seed: number; startNumber?: number; star?: string }, n: number, skip?: ReadonlySet<string>): Subject[] => {
  const from = (cfg.startNumber ?? 1) - 1;
  const all = cast(themesOf(cfg.themes), from + n, cfg.seed, skip, cfg.star);
  return all.length >= from + n ? all.slice(from) : cast(themesOf(cfg.themes), n, cfg.seed + from, skip);
};

/* ------------------------------- dot to dot ------------------------------- */

/** Subjects whose outline doesn't make a picture on its own (thin frames, floating pieces). */
const NO_DOTS = new Set(["space-cat", "space-bear", "bicycle", "scooter", "pterodactyl", "satellite", "spider", "cherries", "wand", "hearts", "moon", "yarn", "balloon", "sleigh", "books", "bat", "candy-cane", "jellyfish", "helicopter", "racecar", "love-letter", "tree", "snow-globe", "rainbow", "digger", "castle", "witch-cat", "witch-bear", "wizard-cat", "santa-bear", "santa-cat", "easter-bunny", "reindeer", "mug", "crab", "christmas-tree", "turkey"]);
const DOTS: Record<Level, { n: number; min: number; size: number }> = { easy: { n: 25, min: 24, size: 13 }, medium: { n: 45, min: 18, size: 10.5 }, hard: { n: 80, min: 13, size: 9 } };

function dotToDotPages(ctx: Ctx, cfg: Cfg<"dot-to-dot">): { pages: Page[]; keys: Page[] } {
  const n = activityCount(cfg);
  const first = cfg.startNumber ?? 1;
  const subjects = run(cfg, n, NO_DOTS);
  const b = ctx.box;
  const d = DOTS[cfg.difficulty];
  const fs = Math.max(d.size, ctx.style.largePrint ? 12 : 0);
  const pages = subjects.map((sub, i) => {
    const w = b.width;
    // The title depends on the number of dots, which depends on the room under the title: measure with a stand-in.
    const room = top(ctx, "Dot to Dot 00", "x").y;
    const h = b.y + b.height - room;
    const pad = fs * 1.9;
    const shapes = fit(sub.draw(), pad, pad * 0.7, w - pad * 2, h - pad * 1.4);
    const r = rasterize(shapes, w, h, 1);
    const line = outline(r);
    const away = fromOutline(r, line);
    const dots = pickDots(line, d.n, d.min);
    const inner = visible(shapes, r, (x, y) => away(x, y) > 7).flat();
    const head = top(ctx, `Dot to Dot ${first + i}`, `Join the dots from 1 to ${dots.length}, then color the picture.`);
    const els = [...head.els, drawing({ w, h, shapes: [...inner, ...dots.map((p, k) => ink(oval(p[0], p[1], k === 0 ? 3.4 : 2.3)))] }, { x: b.x, y: room, width: w, height: h }, { weight: cfg.difficulty === "easy" ? 2.6 : 1.8, name: sub.name })];
    els.push(...numberDots(ctx, dots, fs, (x, y) => r.top[Math.round(y + 0.5) * r.w + Math.round(x + 0.5)] >= 0, { x: b.x, y: room, width: w, height: h }));
    return page(ctx, "dot-to-dot", els, { label: `Dot to Dot ${first + i}`, generator: { kind: "dot-to-dot", seed: cfg.seed, params: { picture: sub.key, dots: dots.length } } });
  });
  const keys = keyPages(ctx, "dot-to-dot", n, (i) => `${first + i}. ${subjects[i].name}`, (i, c) => [drawing({ w: 200, h: 200, shapes: fit(subjects[i].draw(), 6, 6, 188, 188) }, c, { weight: 1, name: subjects[i].name })]);
  return { pages, keys };
}

/** Number each dot, outside the picture where there's room, never on another number or dot. */
function numberDots(ctx: Ctx, dots: Pt[], fs: number, inside: (x: number, y: number) => boolean, at: Box): Element[] {
  const placed: Array<{ x0: number; y0: number; x1: number; y1: number }> = [];
  const family = ctx.style.label;
  return dots.map((p, i) => {
    const s = String(i + 1);
    const tw = textWidth(s, family, i === 0, fs);
    const th = fs * 0.78;
    let best = { cost: Infinity, cx: 0, cy: 0 };
    for (const reach of [0, 3, 7])
      for (let a = 0; a < 16; a++) {
        const t = (a * Math.PI) / 8;
        const cx = p[0] + Math.cos(t) * (tw / 2 + 4 + reach);
        const cy = p[1] + Math.sin(t) * (th / 2 + 4.5 + reach);
        const k = { x0: cx - tw / 2 - 1, x1: cx + tw / 2 + 1, y0: cy - th / 2 - 1, y1: cy + th / 2 + 1 };
        let cost = reach * 0.6 + (inside(Math.max(0, Math.min(at.width - 1, cx)), Math.max(0, Math.min(at.height - 1, cy))) ? 5 : 0);
        if (k.x0 < 0 || k.y0 < 0 || k.x1 > at.width || k.y1 > at.height) cost += 60;
        for (const o of placed) if (o.x0 < k.x1 && o.x1 > k.x0 && o.y0 < k.y1 && o.y1 > k.y0) cost += 40;
        for (const q of dots) if (q !== p && q[0] > k.x0 - 2.5 && q[0] < k.x1 + 2.5 && q[1] > k.y0 - 2.5 && q[1] < k.y1 + 2.5) cost += 40;
        if (cost < best.cost) best = { cost, cx, cy };
      }
    placed.push({ x0: best.cx - tw / 2 - 1, x1: best.cx + tw / 2 + 1, y0: best.cy - th / 2 - 1, y1: best.cy + th / 2 + 1 });
    return text({ x: at.x + best.cx - tw / 2 - 4, y: at.y + best.cy - fs * 0.6, width: tw + 8, height: fs * 1.13, text: s, fontSize: fs, bold: i === 0, fontFamily: family, align: "center", lineHeight: 1, color: INK, name: "Dot number" });
  });
}

/* ----------------------------- color by number ---------------------------- */

/** Key numbers per level: plain numbers, answers to sums, answers to times tables. */
const CODES: Record<Level, number[]> = { easy: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], medium: [5, 6, 7, 8, 9, 10, 4, 11, 12, 3], hard: [6, 8, 10, 12, 9, 15, 16, 18, 20, 24] };
const CBN_NOTE: Record<Level, string> = {
  easy: "Find each number in the key and color to match. Spaces with no number stay white.",
  medium: "Add up the sum in each space, then color it with the answer's color.",
  hard: "Work out the times table in each space, then color it with the answer's color.",
};
const CBN_NAME: Record<Level, string> = { easy: "Color by Number", medium: "Color by Addition", hard: "Color by Multiplication" };

function colorByNumberPages(ctx: Ctx, cfg: Cfg<"color-by-number">): Page[] {
  const n = activityCount(cfg);
  const first = cfg.startNumber ?? 1;
  const themes = themesOf(cfg.themes);
  const b = ctx.box;
  return run(cfg, n).flatMap((sub, i) => {
    const rng = createRng(cfg.seed + (first + i) * 7919);
    const head = top(ctx, `${CBN_NAME[cfg.difficulty]} ${first + i}`, CBN_NOTE[cfg.difficulty]);
    const keyH = 58;
    const w = b.width;
    const h = b.y + b.height - head.y - keyH - 12;
    // A blue animal on blue water would melt into it.
    const subject = sub.draw().map((s) => (crayonOf(s) === "Light blue" ? { ...s, color: CRAYONS.Blue } : s));
    const scene = scenePage(rng, w, h, subject, { setting: settingOf(sub.key, themes), busy: cfg.difficulty === "easy" ? 0.05 : 0.3, mirrored: rng() < 0.4 });
    // Details too small to hold a number would be left as guesses, so they go.
    // Bubbles and clouds the color of the sky stay white.
    const small = (s: Shape, most: number) => {
      const k = boundsOf(s.g);
      return Math.min(k.x1 - k.x0, k.y1 - k.y0) <= most;
    };
    const shapes = scene.shapes.filter((s) => s.fill !== "paper" || !small(s, 13)).map((s) => (s.fill === "paper" && crayonOf(s) === "Light blue" && small(s, 60) ? { ...s, color: CRAYONS.White } : s));
    const found = regions(shapes, rasterize(shapes, w, h, 1), 1.8).filter((g) => g.crayon !== "White" && g.crayon !== "Black");
    // The smallest space that takes a number a child can read; anything smaller is left to them.
    const least = 5.8;
    const used: Crayon[] = [];
    for (const g of [...found].sort((x, y) => y.r - x.r)) if (!used.includes(g.crayon) && g.r >= least) used.push(g.crayon);
    const code = new Map(used.map((c, k) => [c, CODES[cfg.difficulty][k]]));
    const art = drawing({ w, h, shapes }, { x: b.x, y: head.y, width: w, height: h }, { weight: 1.8, name: sub.name });
    const nums = found.flatMap((g): Element[] => {
      const value = code.get(g.crayon);
      if (value === undefined || g.r < least) return [];
      let s = String(value);
      let size = Math.min(17, Math.max(8, g.r * 1.15));
      if (cfg.difficulty !== "easy") {
        const sum = question(rng, value, cfg.difficulty);
        const fitted = Math.min(15, (g.r * 1.9) / textWidth(sum, ctx.style.label, false, 1));
        if (fitted >= 7.5) [s, size] = [sum, fitted];
      }
      const tw = textWidth(s, ctx.style.label, false, size) + 6;
      return [text({ x: b.x + g.x - tw / 2, y: head.y + g.y - size * 0.6, width: tw, height: size * 1.13, text: s, fontSize: size, fontFamily: ctx.style.label, align: "center", lineHeight: 1, color: "#222222", name: "Color number" })];
    });
    const ky = b.y + b.height - keyH;
    const cols = Math.ceil(used.length / 2);
    const cw = w / cols;
    const ks = Math.max(ctx.style.sizes.small, 11);
    const order = [...used].sort((x, y) => code.get(x)! - code.get(y)!);
    const key = order.flatMap((c, k): Element[] => {
      const x = b.x + (k % cols) * cw;
      const y = ky + Math.floor(k / cols) * 30;
      return [
        rect({ x: x + 2, y, width: 24, height: 24, fill: null, stroke: INK, strokeWidth: 1, cornerRadius: 6, name: "Color key" }),
        label(ctx, String(code.get(c)), x + 2, y + 5, 24, 12, { bold: true, align: "center" }),
        label(ctx, c, x + 32, y + 12 - ks * 0.6, cw - 34, fitSize(c, ctx.style.label, false, ks, 7, cw - 36, 1)),
      ];
    });
    const p = page(ctx, "color-by-number", [...head.els, art, ...nums, ...key], { label: `${CBN_NAME[cfg.difficulty]} ${first + i}`, generator: { kind: "color-by-number", seed: cfg.seed, params: { picture: sub.key, colors: used.length } } });
    return cfg.blankBacks ? [p, blankBack(ctx)] : [p];
  });
}

function question(rng: () => number, value: number, level: Level): string {
  if (level === "medium") {
    const a = randInt(rng, 1, Math.max(1, value - 1));
    return `${a}+${value - a}`;
  }
  const pairs: string[] = [];
  for (let a = 2; a <= value / 2; a++) if (value % a === 0) pairs.push(`${a}×${value / a}`);
  return pairs[randInt(rng, 0, pairs.length - 1)] ?? `1×${value}`;
}

/* ---------------------------------- i spy --------------------------------- */

const SPY: Record<Level, { kinds: number; min: number; max: number }> = { easy: { kinds: 5, min: 3, max: 7 }, medium: { kinds: 7, min: 3, max: 8 }, hard: { kinds: 8, min: 4, max: 9 } };

/** Different subjects for each page, going round the theme before any comes back. */
function deal(themes: ReturnType<typeof themesOf>, seed: number, pages: number, each: number): Subject[][] {
  let pool = subjectsOf(themes);
  if (pool.length < each) pool = [...pool, ...subjectsOf(themesOf([])).filter((s) => !pool.some((p) => p.key === s.key))];
  const rng = createRng(seed);
  let left: Subject[] = [];
  return Array.from({ length: pages }, () => {
    const hand: Subject[] = [];
    while (hand.length < each) {
      if (!left.length) left = shuffle(rng, pool);
      const at = left.findIndex((s) => !hand.some((k) => k.key === s.key));
      if (at < 0) left = [...left, ...shuffle(rng, pool)];
      else hand.push(...left.splice(at, 1));
    }
    return hand;
  });
}

function iSpyPages(ctx: Ctx, cfg: Cfg<"i-spy">): { pages: Page[]; keys: Page[] } {
  const n = activityCount(cfg);
  const first = cfg.startNumber ?? 1;
  const lv = SPY[cfg.difficulty];
  const b = ctx.box;
  const hands = deal(themesOf(cfg.themes), cfg.seed, n, lv.kinds);
  const counts = hands.map((h, i) => {
    const rng = createRng(cfg.seed + 101 * (i + 1));
    return h.map(() => randInt(rng, lv.min, lv.max));
  });
  const pages = hands.map((hand, i) => {
    const rng = createRng(cfg.seed + 31 * (i + 1));
    const head = top(ctx, `I Spy ${first + i}`, "How many of each can you find? Write the number in the box.");
    const keyH = 62;
    const w = b.width;
    const h = b.y + b.height - head.y - keyH - 12;
    const items = shuffle(rng, hand.flatMap((s, k) => Array.from({ length: counts[i][k] }, () => s)));
    // A loose grid keeps the page evenly full, with every picture whole.
    const cols = Math.max(2, Math.round(Math.sqrt((items.length * w) / h)));
    const rows = Math.ceil(items.length / cols);
    const cell = { w: (w - 16) / cols, h: (h - 16) / rows };
    const gaps = new Set(shuffle(rng, Array.from({ length: cols * rows }, (_, k) => k)).slice(0, cols * rows - items.length));
    const spots = Array.from({ length: cols * rows }, (_, k) => k).filter((k) => !gaps.has(k));
    const r = Math.min(cell.w, cell.h) / 2;
    const shapes = items.flatMap((s, k) => {
      const size = r * (1.72 + rng() * 0.2);
      const dx = (cell.w - size) * (0.2 + rng() * 0.6);
      const dy = (cell.h - size) * (0.2 + rng() * 0.6);
      return fit(put(s.draw(), 0, 0, 1, randInt(rng, -14, 14)), 8 + (spots[k] % cols) * cell.w + dx, 8 + Math.floor(spots[k] / cols) * cell.h + dy, size, size);
    });
    const thin = Math.min(1, Math.max(0.55, r / 48));
    const cw = w / hand.length;
    const ky = b.y + b.height - keyH;
    const icon = Math.min(38, cw * 0.5);
    const els: Element[] = [
      ...head.els,
      drawing({ w, h, shapes: [...shapes.map((s) => ({ ...s, w: s.w * thin })), stroke(boxGeo(0, 0, w, h, 10), 1)] }, { x: b.x, y: head.y, width: w, height: h }, { weight: 1.7, name: "I spy picture" }),
      ...hand.flatMap((s, k): Element[] => [
        drawing({ w: 60, h: 60, shapes: fit(s.draw(), 2, 2, 56, 56) }, { x: b.x + k * cw + cw * 0.04, y: ky + (keyH - icon) / 2, width: icon, height: icon }, { weight: 0.9, name: s.name }),
        rect({ x: b.x + k * cw + cw * 0.04 + icon + 3, y: ky + (keyH - Math.min(28, cw * 0.38)) / 2, width: Math.min(28, cw * 0.38), height: Math.min(28, cw * 0.38), fill: null, stroke: INK, strokeWidth: 1, cornerRadius: 4, name: "Answer box" }),
      ]),
    ];
    return page(ctx, "i-spy", els, { label: `I Spy ${first + i}`, generator: { kind: "i-spy", seed: cfg.seed, params: { answers: hand.map((s, k) => `${s.name} ${counts[i][k]}`).join(", ") } } });
  });
  const keys = keyPages(ctx, "i-spy", n, (i) => `I Spy ${first + i}`, (i, c) => {
    const cols = 3;
    const cw = c.width / cols;
    const rh = Math.min(54, c.height / Math.ceil(hands[i].length / cols));
    const s = Math.min(rh - 8, cw * 0.5);
    return hands[i].flatMap((sub, k): Element[] => {
      const x = c.x + (k % cols) * cw;
      const y = c.y + Math.floor(k / cols) * rh;
      return [drawing({ w: 60, h: 60, shapes: fit(sub.draw(), 2, 2, 56, 56) }, { x, y, width: s, height: s }, { weight: 0.7, name: sub.name }), label(ctx, String(counts[i][k]), x + s + 5, y + s / 2 - 8, cw - s - 5, 14, { bold: true })];
    });
  });
  return { pages, keys };
}

/* --------------------------- spot the difference -------------------------- */

const DIFFS: Record<Level, number> = { easy: 5, medium: 7, hard: 10 };

interface Item {
  x: number;
  y: number;
  r: number;
  rot: number;
  /** Subject index, or a filler shape. */
  what: number | "star" | "heart" | "flower" | "ring";
}

function spotPair(hand: Subject[], w: number, h: number, seed: number, diffs: number): { a: Item[]; b: Item[]; spots: Item[] } {
  const rng = createRng(seed);
  const u = Math.min(w * 0.62, h);
  const discs = pack(rng, w, h, [{ r: u * 0.24, n: 5 }, { r: u * 0.17, n: 6 }, { r: u * 0.13, n: 5 }], { gap: u * 0.012 });
  const small = pack(rng, w, h, [{ r: u * 0.055, n: 14 }, { r: u * 0.036, n: 16 }], { gap: u * 0.018, taken: discs });
  const fillers = ["star", "heart", "flower", "ring"] as const;
  const a: Item[] = [
    ...discs.map((d, i): Item => ({ x: d.x, y: d.y, r: d.r, rot: randInt(rng, -8, 8), what: i % (hand.length - 2) })),
    ...small.map((d, i): Item => ({ x: d.x, y: d.y, r: d.r, rot: randInt(rng, -18, 18), what: fillers[i % 4] })),
  ];
  const order = shuffle(rng, a.map((_, i) => i));
  const big = order.filter((i) => typeof a[i].what === "number");
  const tiny = order.filter((i) => typeof a[i].what !== "number" && a[i].r > u * 0.05);
  const b: Array<Item | null> = a.map((k) => ({ ...k }));
  const spots: Item[] = [];
  for (let k = 0; k < diffs; k++) {
    const pick = k % 2 === 0 && big.length ? big.shift()! : (tiny.shift() ?? big.shift()!);
    const item = a[pick];
    spots.push(item);
    if (typeof item.what === "number") {
      // Gone, swapped for something else, or shrunk.
      if (k % 6 === 0) b[pick] = { ...item, what: hand.length - 1 - ((k / 6) % 2) };
      else if (k % 6 === 2) b[pick] = null;
      else b[pick] = { ...item, r: item.r * 0.58 };
    } else if (k % 4 === 1) b[pick] = null;
    else b[pick] = { ...item, what: fillers[(fillers.indexOf(item.what) + 1 + (k % 3)) % 4] };
  }
  return { a, b: b.filter((k): k is Item => k !== null), spots };
}

function drawItems(items: Item[], hand: Subject[], u: number): Shape[] {
  return items.flatMap(({ x, y, r, rot, what }) => {
    if (typeof what === "number") {
      const k = Math.min(1, Math.max(0.6, r / (u * 0.22)));
      return fit(put(hand[what].draw(), 0, 0, 1, rot), x - r, y - r, r * 2, r * 2).map((s) => ({ ...s, w: s.w * k }));
    }
    if (what === "star") return [area(softStar(x, y, r, rot), "sun")];
    if (what === "heart") return [area(heart(x, y, r, rot), "accent")];
    if (what === "flower") return flower("daisy", x, y, r, rot, 9999);
    return [area(oval(x, y, r * 0.8), "accent2"), area(oval(x, y, r * 0.38), "light", 0.8)];
  });
}

function spotDifferencePages(ctx: Ctx, cfg: Cfg<"spot-difference">): { pages: Page[]; keys: Page[] } {
  const n = activityCount(cfg);
  const first = cfg.startNumber ?? 1;
  const b = ctx.box;
  const diffs = DIFFS[cfg.difficulty];
  const hands = deal(themesOf(cfg.themes), cfg.seed, n, 9);
  const start = top(ctx, "Spot the Difference 00", "x").y;
  const w = b.width;
  const gap = 14;
  const h = (b.y + b.height - start - gap) / 2;
  const u = Math.min(w * 0.62, h);
  const pairs = hands.map((hand, i) => spotPair(hand, w, h, cfg.seed + 977 * (i + 1), diffs));
  const frame = stroke(boxGeo(0, 0, w, h, 10), 1.1);
  const pages = pairs.map((pair, i) => {
    const head = top(ctx, `Spot the Difference ${first + i}`, `Find ${diffs} things that changed in the second picture and circle them.`);
    return page(
      ctx,
      "spot-difference",
      [
        ...head.els,
        drawing({ w, h, shapes: [...drawItems(pair.a, hands[i], u), frame] }, { x: b.x, y: start, width: w, height: h }, { weight: 1.7, name: "First picture" }),
        drawing({ w, h, shapes: [...drawItems(pair.b, hands[i], u), frame] }, { x: b.x, y: start + h + gap, width: w, height: h }, { weight: 1.7, name: "Second picture" }),
      ],
      { label: `Spot the Difference ${first + i}`, generator: { kind: "spot-difference", seed: cfg.seed, params: { differences: diffs } } },
    );
  });
  const keys = keyPages(ctx, "spot-difference", n, (i) => `Spot the Difference ${first + i}`, (i, c) => {
    const s = Math.min(c.width / w, c.height / h);
    const at = { x: c.x, y: c.y, width: w * s, height: h * s };
    return [
      drawing({ w, h, shapes: [...drawItems(pairs[i].b, hands[i], u), frame] }, at, { weight: 0.7, name: "Second picture" }),
      drawing({ w, h, shapes: [...pairs[i].spots.map((k) => stroke(oval(k.x, k.y, k.r + 10), 1))] }, at, { weight: 2.2, name: "Differences" }),
    ];
  });
  return { pages, keys };
}

/* ------------------------------ shadow match ------------------------------ */

const ROWS: Record<Level, number> = { easy: 4, medium: 5, hard: 6 };

/** How much two drawings' outlines overlap when laid on top of each other (1 = the same shadow). */
function sameness(a: Uint8Array, b: Uint8Array): number {
  let both = 0;
  let any = 0;
  for (let i = 0; i < a.length; i++) {
    both += a[i] & b[i];
    any += a[i] | b[i];
  }
  return any ? both / any : 1;
}

const shadowBits = (s: Subject): Uint8Array => Uint8Array.from(rasterize(fit(s.draw(), 1, 1, 46, 46), 48, 48, 1).top, (v) => (v >= 0 ? 1 : 0));

/** Sets of pictures whose shadows can be told apart. */
function shadowSets(cfg: Cfg<"shadow-match">, n: number, rows: number): Subject[][] {
  const pool = cast(themesOf(cfg.themes), Math.min(CAST_FOR_SHADOWS, Math.max(24, rows * 4)), cfg.seed);
  const bits = new Map(pool.map((s) => [s.key, shadowBits(s)]));
  const uses = new Map<string, number>();
  return Array.from({ length: n }, (_, i) => {
    const rng = createRng(cfg.seed + 463 * (i + 1));
    const order = shuffle(rng, pool).sort((a, b) => (uses.get(a.key) ?? 0) - (uses.get(b.key) ?? 0));
    for (let limit = 0.72; ; limit += 0.05) {
      const set: Subject[] = [];
      for (const s of order) if (set.length < rows && set.every((k) => sameness(bits.get(k.key)!, bits.get(s.key)!) < limit)) set.push(s);
      if (set.length < rows) continue;
      for (const s of set) uses.set(s.key, (uses.get(s.key) ?? 0) + 1);
      return set;
    }
  });
}
const CAST_FOR_SHADOWS = 48;

function shadowMatchPages(ctx: Ctx, cfg: Cfg<"shadow-match">): { pages: Page[]; keys: Page[] } {
  const n = activityCount(cfg);
  const first = cfg.startNumber ?? 1;
  const rows = ROWS[cfg.difficulty];
  const b = ctx.box;
  const sets = shadowSets(cfg, n, rows);
  const orders = sets.map((set, i) => {
    const rng = createRng(cfg.seed + 7 * (i + 1));
    // Mixed enough that at most one shadow sits straight across from its picture.
    for (;;) {
      const o = shuffle(rng, set.map((_, k) => k));
      if (o.filter((v, k) => v === k).length <= 1) return o;
    }
  });
  const pages = sets.map((set, i) => {
    const head = top(ctx, `Shadow Match ${first + i}`, "Draw a line from each picture to its shadow.");
    const h = b.y + b.height - head.y;
    const rh = h / rows;
    const s = Math.min(rh * 0.88, b.width * 0.32);
    const fs = ctx.style.sizes.label;
    const els: Element[] = [...head.els];
    set.forEach((sub, k) => {
      const y = head.y + k * rh + (rh - s) / 2;
      const other = set[orders[i][k]];
      els.push(
        label(ctx, String(k + 1), b.x, y + s / 2 - fs * 0.6, 22, fs, { bold: true }),
        drawing({ w: 200, h: 200, shapes: fit(sub.draw(), 4, 4, 192, 192) }, { x: b.x + 26, y, width: s, height: s }, { weight: 1.7, name: sub.name }),
        drawing({ w: 200, h: 200, shapes: fit(other.draw(), 4, 4, 192, 192).map((q) => ({ ...q, fill: q.fill === "none" ? ("none" as const) : ("ink" as const) })) }, { x: b.x + b.width - 26 - s, y, width: s, height: s }, { weight: 1.7, name: `${other.name} shadow` }),
        label(ctx, "ABCDEF"[k], b.x + b.width - 20, y + s / 2 - fs * 0.6, 20, fs, { bold: true, align: "right" }),
        drawing({ w: 10, h: 10, shapes: [ink(oval(5, 5, 4))] }, { x: b.x + 26 + s + 14, y: y + s / 2 - 5, width: 10, height: 10 }, { weight: 1, name: "Dot" }),
        drawing({ w: 10, h: 10, shapes: [ink(oval(5, 5, 4))] }, { x: b.x + b.width - 26 - s - 24, y: y + s / 2 - 5, width: 10, height: 10 }, { weight: 1, name: "Dot" }),
      );
    });
    return page(ctx, "shadow-match", els, { label: `Shadow Match ${first + i}`, generator: { kind: "shadow-match", seed: cfg.seed, params: { answers: answersOf(orders[i]) } } });
  });
  const keys = keyPages(ctx, "shadow-match", n, (i) => `Shadow Match ${first + i}`, (i, c) =>
    sets[i].map((sub, k) => label(ctx, `${k + 1} ${sub.name}: ${"ABCDEF"[orders[i].indexOf(k)]}`, c.x + (k % 2) * (c.width / 2), c.y + Math.floor(k / 2) * (ctx.style.sizes.key * 1.5), c.width / 2 - 4, fitSize(`${k + 1} ${sub.name}: A`, ctx.style.label, false, ctx.style.sizes.key, 6, c.width / 2 - 6, 1))),
  );
  return { pages, keys };
}

const answersOf = (order: number[]) => order.map((_, k) => `${k + 1}${"ABCDEF"[order.indexOf(k)]}`).join(" ");

/* ------------------------------- how to draw ------------------------------ */

/** Too fiddly to copy in five steps. */
const NO_DRAW = new Set(["bicycle", "castle", "sleigh", "snow-globe", "digger", "satellite", "easter-basket", "heart-jar", "racecar", "train", "books", "mixer", "robot", "violin", "haunted-house"]);

function howToDrawPages(ctx: Ctx, cfg: Cfg<"how-to-draw">): Page[] {
  const b = ctx.box;
  return cast(themesOf(cfg.themes), activityCount(cfg), cfg.seed, NO_DRAW, cfg.star).flatMap((sub) => {
    const S = 300;
    const shapes = fit(sub.draw(), 12, 12, S - 24, S - 24);
    const parts = visible(shapes, rasterize(shapes, S, S, 2));
    // Big shapes first, details last.
    const size = shapes.map((s) => {
      const k = boundsOf(s.g);
      return (k.x1 - k.x0) * (k.y1 - k.y0);
    });
    const order = shapes.map((_, i) => i).sort((x, y) => size[y] - size[x] || x - y);
    const cuts = [0.1, 0.24, 0.44, 0.7, 1].map((k, i) => Math.max(i + 1, Math.round(order.length * k)));
    const step = (i: number) => cuts.findIndex((c) => order.indexOf(i) < c);
    const head = top(ctx, `How to Draw: ${sub.name}`, "Copy the new black lines in each step. Draw lightly at first.");
    const gap = 12;
    const cw = (b.width - gap) / 2;
    const ch = (b.y + b.height - head.y - gap * 2) / 3;
    const s = Math.min(cw, ch) - 6;
    const fs = ctx.style.sizes.label;
    const els: Element[] = [...head.els];
    for (let k = 0; k < 6; k++) {
      const x = b.x + (k % 2) * (cw + gap);
      const y = head.y + Math.floor(k / 2) * (ch + gap);
      els.push(rect({ x, y, width: cw, height: ch, fill: null, stroke: LIGHT, strokeWidth: 1, cornerRadius: 10, name: "Step" }));
      const at = { x: x + (cw - s) / 2, y: y + (ch - s) / 2, width: s, height: s };
      const old = parts.flatMap((p, i) => (step(i) < k ? p : []));
      const fresh = parts.flatMap((p, i) => (step(i) === k ? p : []));
      const done = k === 5;
      if (old.length) els.push(drawing({ w: S, h: S, shapes: old }, at, { weight: done ? 1.6 : 1.1, line: done ? INK : "#a8a8a8", name: `Steps 1 to ${k}` }));
      if (fresh.length) els.push(drawing({ w: S, h: S, shapes: fresh.map((q) => (q.fill === "paper" ? { ...q, fill: "none" as const } : q)) }, at, { weight: 1.8, name: `Step ${k + 1}` }));
      els.push(label(ctx, done ? "Done!" : String(k + 1), x + 9, y + 7, 80, fs, { bold: true }));
    }
    const turn = top(ctx, `Your Turn: ${sub.name}`, "Now draw your own. Add a background, then color it in.");
    const own = [...turn.els, rect({ x: b.x, y: turn.y, width: b.width, height: b.y + b.height - turn.y, fill: null, stroke: INK, strokeWidth: 1.4, cornerRadius: 14, name: "Drawing space" })];
    return [page(ctx, "how-to-draw", els, { label: `How to draw: ${sub.name}`, generator: { kind: "how-to-draw", seed: cfg.seed, params: { picture: sub.key } } }), page(ctx, "how-to-draw", own, { label: `Your turn: ${sub.name}` })];
  });
}

/* --------------------------------- tracing -------------------------------- */

const LETTER_PICTURES: Array<[string, string]> = [
  ["Apple", "apple"], ["Bear", "bear"], ["Cat", "cat"], ["Dog", "dog"], ["Elephant", "elephant"], ["Fox", "fox"], ["Giraffe", "giraffe"], ["Horse", "horse"], ["Ice cream", "icecream"], ["Jellyfish", "jellyfish"], ["Koala", "koala"], ["Lion", "lion"], ["Monkey", "monkey"],
  ["Narwhal", "narwhal"], ["Owl", "owl"], ["Panda", "panda"], ["Queen bee", "bee"], ["Rocket", "rocket"], ["Sheep", "sheep"], ["Tiger", "tiger"], ["Unicorn", "unicorn"], ["Violin", "violin"], ["Whale", "whale"], ["Box", "present"], ["Yarn", "yarn"], ["Zebra", "zebra"],
];
const NUMBER_WORDS = ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty"];
const COUNTABLE = ["strawberry", "star", "cupcake", "fish", "ladybug", "duck", "heart", "apple", "butterfly", "cookie", "chick", "acorn", "flower", "snail", "bee", "donut", "mushroom", "cherries", "starfish", "owl"];
const SIGHT_WORDS = ["the", "and", "you", "can", "see", "my", "we", "go", "like", "is", "it", "me", "look", "come", "said", "play", "one", "two", "red", "blue", "big", "little", "up", "down", "here", "help", "jump", "run", "make", "find"];

/** A writing line: top, dashed middle, and the line letters stand on. `cap` is the height of a capital. */
function guide(x: number, y: number, width: number, cap: number): Element[] {
  const d = `M0 0H${width}M0 ${cap}H${width}`;
  const n = Math.max(1, Math.round(width / 9));
  const mid = Array.from({ length: n }, (_, i) => `M${((i * width) / n).toFixed(1)} ${cap / 2}h5`).join("");
  return [
    path({ x, y, width, height: cap, viewBoxW: width, viewBoxH: cap, d: "", fill: null, stroke: null, strokeWidth: 0, layers: [{ d, stroke: "#b4b4b4", strokeWidth: 0.8 }, { d: mid, stroke: "#cfcfcf", strokeWidth: 0.8 }], name: "Writing line" }),
  ];
}

/** Words or letters on a writing line, dashed for tracing (or solid, as the example to copy). */
function pen(s: string, x: number, y: number, cap: number, look: "trace" | "solid"): Element {
  const k = cap / 100;
  const w = widthOf(s) * k;
  const strokes = strokesOf(s).map((g) => place(g, 0, 0, k));
  const d = look === "trace" ? dashes(strokes, Math.max(3, cap * 0.075), Math.max(3.4, cap * 0.09)) : strokes.map(toD).join("");
  // Letters with tails reach below the line they stand on.
  const h = cap * (descends(s) ? 1.52 : 1);
  return path({ x, y, width: Math.max(1, w), height: h, viewBoxW: Math.max(1, w), viewBoxH: h, d: "", fill: null, stroke: null, strokeWidth: 0, layers: [{ d, stroke: look === "trace" ? "#6e6e6e" : INK, strokeWidth: look === "trace" ? Math.max(1.8, cap * 0.045) : Math.max(2.4, cap * 0.075) }], name: look === "trace" ? "Trace" : "Example" });
}

/** A row of the same letter or word to trace, as many as fit; `free` leaves the last ones for writing alone. */
function traceRow(s: string, x: number, y: number, width: number, cap: number, free = 0): Element[] {
  const w = (widthOf(s) * cap) / 100;
  const gap = cap * 0.62;
  const n = Math.max(1, Math.floor((width - cap * 0.2 + gap) / (w + gap)));
  const step = n > 1 ? (width - cap * 0.2 - w) / (n - 1) : 0;
  const els = guide(x, y, width, cap);
  for (let i = 0; i < Math.max(1, n - free); i++) els.push(pen(s, x + cap * 0.1 + i * Math.min(step, (w + gap) * 1.35), y, cap, "trace"));
  return els;
}

/** A big letter with a numbered dot where each stroke starts. */
function bigLetter(ctx: Ctx, s: string, x: number, y: number, cap: number): Element[] {
  const k = cap / 100;
  const strokes = strokesOf(s);
  const els: Element[] = [pen(s, x, y, cap, "solid")];
  const taken: Pt[] = [];
  strokes.forEach((g, i) => {
    const start = g[0].p as unknown as Pt;
    let p: Pt = [start[0] * k, start[1] * k];
    while (taken.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 13)) p = [p[0] + 14, p[1]];
    taken.push(p);
    els.push(drawing({ w: 14, h: 14, shapes: [area(oval(7, 7, 6.4), "white", 1)] }, { x: x + p[0] - 7, y: y + p[1] - 7, width: 14, height: 14 }, { weight: 0.9, name: "Stroke start" }));
    els.push(label(ctx, String(i + 1), x + p[0] - 7, y + p[1] - 5.2, 14, 9, { bold: true, align: "center" }));
  });
  return els;
}

const picture = (key: string, at: Box, weight = 1.7): Element => {
  const s = subjectOf(key);
  return drawing({ w: 200, h: 200, shapes: fit(s.draw(), 6, 6, 188, 188) }, at, { weight, name: s.name });
};

/** Ornament a page can carry in place of a subject, for grown-up books. */
export const ORNAMENTS = ["mandala", "bouquet"];

/**
 * The drawing on a title page, a divider or a closing page: a subject's key,
 * or one of ORNAMENTS. Null for a key the library doesn't have.
 */
export function pagePicture(key: string, at: Box, weight = 2.2): Element | null {
  if (key === "mandala") {
    const s = Math.min(at.width, at.height);
    return drawing(mandalaPage(createRng(11), s, s, 0.3), at, { weight: 1.1, name: "Mandala" });
  }
  if (key === "bouquet") return drawing(bouquetPage(createRng(4), at.width, at.height, 0.35), at, { weight: 1.1, name: "Bouquet" });
  return isSubject(key) ? picture(key, at, weight) : null;
}

/** Rows filling the rest of a page: how many of height `cap` fit, and where each goes. */
function rowsFrom(ctx: Ctx, y: number, cap: number, tails: boolean): number[] {
  const step = cap * (tails ? 1.72 : 1.42);
  const room = ctx.box.y + ctx.box.height - y;
  const n = Math.max(1, Math.floor((room + step - cap * (tails ? 1.5 : 1)) / step));
  const extra = Math.min(step * 0.35, (room - (n - 1) * step - cap * (tails ? 1.5 : 1)) / Math.max(1, n - 1));
  return Array.from({ length: n }, (_, i) => y + i * (step + Math.max(0, extra)));
}

function letterPage(ctx: Ctx, i: number, only: "both" | "upper" | "lower"): Page {
  const b = ctx.box;
  const [word, key] = LETTER_PICTURES[i];
  const L = String.fromCharCode(65 + i);
  const l = L.toLowerCase();
  const show = only === "both" ? `${L}${l}` : only === "upper" ? L : l;
  const head = top(ctx, only === "both" ? `Letter ${L}` : only === "upper" ? `Capital ${L}` : `Small ${l}`, (only === "lower" ? `${l} is for ${word.toLowerCase()}` : `${L} is for ${word}`).replace(/^x is for (box)$/i, `${show.slice(0, 1)} is at the end of $1`));
  const cap = Math.min(150, b.width * 0.26);
  const els = [...head.els];
  const gapped = only === "both" ? [L, l] : [show];
  let x = b.x + 10;
  for (const s of gapped) {
    els.push(...bigLetter(ctx, s, x, head.y + 8, cap));
    x += (widthOf(s) * cap) / 100 + cap * 0.32;
  }
  const pic = Math.min(b.x + b.width - x, cap * 1.35);
  els.push(picture(key, { x: b.x + b.width - pic, y: head.y, width: pic, height: cap * 1.3 }));
  const row = Math.min(54, b.width * 0.095);
  const ys = rowsFrom(ctx, head.y + cap * (descends(show) ? 1.62 : 1.36), row, true);
  ys.forEach((y, k) => {
    const last = k === ys.length - 1;
    const s = last ? writable(only === "lower" ? word.toLowerCase() : word) : only === "upper" ? L : only === "lower" ? l : k % 2 === 0 ? L : l;
    els.push(...traceRow(s, b.x, y, b.width, row, last || k < ys.length - 3 ? 0 : 99));
  });
  return page(ctx, "tracing", els, { label: only === "both" ? `Letter ${L}` : only === "upper" ? `Capital ${L}` : `Small ${l}` });
}

function numberPage(ctx: Ctx, n: number): Page {
  const b = ctx.box;
  const word = NUMBER_WORDS[n - 1];
  const head = top(ctx, `Number ${n}`, `Count ${n}, then trace the number and the word.`);
  const cap = Math.min(130, b.width * 0.23);
  const els = [...head.els, ...bigLetter(ctx, String(n), b.x + 10, head.y + 8, cap)];
  const x0 = b.x + 10 + (widthOf(String(n)) * cap) / 100 + cap * 0.35;
  const w = b.x + b.width - x0;
  const h = cap * 1.25;
  const cols = Math.min(n, n <= 5 ? 3 : n <= 10 ? 5 : 7);
  const rows = Math.ceil(n / cols);
  const s = Math.min(w / cols, h / rows);
  const what = COUNTABLE[n - 1];
  for (let i = 0; i < n; i++) {
    const at = { x: x0 + (i % cols) * s + (w - cols * s) / 2 + s * 0.06, y: head.y + Math.floor(i / cols) * s + (h - rows * s) / 2 + s * 0.06, width: s * 0.88, height: s * 0.88 };
    els.push(what === "star" ? drawing({ w: 100, h: 100, shapes: [area(softStar(50, 52, 44), "sun")] }, at, { weight: 1.5, name: "Star" }) : what === "flower" ? drawing({ w: 100, h: 100, shapes: flower("daisy", 50, 50, 46, 0, 0) }, at, { weight: 1, name: "Flower" }) : picture(what, at, s < 60 ? 0.9 : 1.4));
  }
  const row = Math.min(54, b.width * 0.095);
  const ys = rowsFrom(ctx, head.y + cap * 1.42, row, true);
  ys.forEach((y, k) => els.push(...traceRow(k < Math.ceil(ys.length / 2) ? String(n) : word, b.x, y, b.width, row, k === ys.length - 1 ? 99 : 0)));
  return page(ctx, "tracing", els, { label: `Number ${n}` });
}

function wordPage(ctx: Ctx, words: string[], pictures: Subject[], no: number): Page {
  const b = ctx.box;
  const head = top(ctx, `Words ${no}`, "Trace each word, then write it on your own.");
  const els = [...head.els];
  const n = words.length;
  const rh = (b.y + b.height - head.y) / n;
  const cap = Math.min(50, rh * 0.27);
  words.forEach((w, i) => {
    const y = head.y + i * rh;
    const pic = pictures[i] ? Math.min(rh * 0.8, b.width * 0.2) : 0;
    if (pic) els.push(drawing({ w: 200, h: 200, shapes: fit(pictures[i].draw(), 6, 6, 188, 188) }, { x: b.x, y: y + rh * 0.06, width: pic, height: pic }, { weight: 1.4, name: pictures[i].name }));
    const x = b.x + (pic ? pic + 14 : 0);
    const width = b.x + b.width - x;
    els.push(...traceRow(w, x, y + rh * 0.05, width, cap));
    els.push(...traceRow(w, x, y + rh * 0.05 + cap * 1.72, width, cap, 99));
  });
  return page(ctx, "tracing", els, { label: `Words ${no}` });
}

/** Paths to trace or cut from left to right, `w` wide and `h` tall. */
function trail(kind: number, w: number, h: number): Geo {
  const m = h / 2;
  const n = Math.max(3, Math.round(w / 74));
  const zig = (k: number): Pt[] => Array.from({ length: k * 2 + 1 }, (_, i) => [(i * w) / (k * 2), i % 2 ? h * 0.08 : h * 0.92]);
  switch (kind % 8) {
    case 0:
      return open([[0, m], [w, m]]);
    case 1:
      return wave(0, w, m, w / n, h * 0.4);
    case 2:
      return open(zig(n));
    case 3:
      return open(Array.from({ length: n * 2 }, (_, i): Pt[] => [[(i * w) / (n * 2), i % 2 ? h * 0.08 : h * 0.92], [((i + 1) * w) / (n * 2), i % 2 ? h * 0.08 : h * 0.92]]).flat());
    case 4:
      return geo(`M0 ${h * 0.92}${Array.from({ length: n }, (_, i) => `C${((i + 0.1) * w) / n} ${-h * 0.2} ${((i + 0.9) * w) / n} ${-h * 0.2} ${((i + 1) * w) / n} ${h * 0.92}`).join("")}`);
    case 5:
      return open(Array.from({ length: 121 }, (_, i): Pt => {
        // Loops, the way a cursive e runs.
        const t = (i / 120) * n * 2 * Math.PI;
        return [(i / 120) * w - Math.sin(t) * (w / n) * 0.36, m + Math.cos(t) * h * 0.42];
      }));
    case 6:
      return open([[0, h * 0.95], [w * 0.5, h * 0.05], [w, h * 0.95]]);
    default:
      return wave(0, w, m, w / 1.5, h * 0.42);
  }
}

const SHAPES: Array<[string, (s: number) => Geo]> = [
  ["circle", (s) => oval(0, 0, s)],
  ["square", (s) => boxGeo(-s * 0.88, -s * 0.88, s * 1.76, s * 1.76)],
  ["triangle", (s) => poly([[0, -s], [s, s * 0.8], [-s, s * 0.8]])],
  ["rectangle", (s) => boxGeo(-s, -s * 0.62, s * 2, s * 1.24)],
  ["oval", (s) => oval(0, 0, s, s * 0.68)],
  ["star", (s) => star(0, s * 0.06, s, 0.45)],
  ["heart", (s) => heart(0, 0, s)],
  ["diamond", (s) => poly([[0, -s], [s * 0.72, 0], [0, s], [-s * 0.72, 0]])],
  ["pentagon", (s) => star(0, 0, s, 0.809, 5)],
  ["hexagon", (s) => poly([0, 1, 2, 3, 4, 5].map((i): Pt => [s * Math.cos((i * Math.PI) / 3), s * Math.sin((i * Math.PI) / 3)]))],
  ["cross", (s) => poly([[-0.32, -1], [0.32, -1], [0.32, -0.32], [1, -0.32], [1, 0.32], [0.32, 0.32], [0.32, 1], [-0.32, 1], [-0.32, 0.32], [-1, 0.32], [-1, -0.32], [-0.32, -0.32]].map(([x, y]): Pt => [x * s, y * s]))],
  ["crescent", (s) => geo(`M${s * 0.35} ${-s}C${-s * 1.1} ${-s * 0.9} ${-s * 1.1} ${s * 0.9} ${s * 0.35} ${s}C${-s * 0.35} ${s * 0.45} ${-s * 0.35} ${-s * 0.45} ${s * 0.35} ${-s}Z`)],
];

/** Dashed outlines, for tracing or cutting. */
function dashed(gs: Geo[], at: Box, on: number, off: number, weight: number, name: string, color: string = INK): Element {
  return path({ ...at, viewBoxW: at.width, viewBoxH: at.height, d: "", fill: null, stroke: null, strokeWidth: 0, layers: [{ d: dashes(gs, on, off), stroke: color, strokeWidth: weight }], name });
}

function linePage(ctx: Ctx, no: number, pairs: Subject[]): Page {
  const b = ctx.box;
  const head = top(ctx, `Lines ${no}`, "Follow each dashed line from picture to picture.");
  const els = [...head.els];
  const rows = 5;
  const rh = (b.y + b.height - head.y) / rows;
  const s = Math.min(rh * 0.78, b.width * 0.17);
  for (let k = 0; k < rows; k++) {
    const y = head.y + k * rh + (rh - s) / 2;
    const from = pairs[(k * 2) % pairs.length];
    const to = pairs[(k * 2 + 1) % pairs.length];
    const w = b.width - s * 2 - 32;
    els.push(drawing({ w: 200, h: 200, shapes: fit(from.draw(), 6, 6, 188, 188) }, { x: b.x, y, width: s, height: s }, { weight: 1.4, name: from.name }));
    els.push(drawing({ w: 200, h: 200, shapes: fit(to.draw(), 6, 6, 188, 188) }, { x: b.x + b.width - s, y, width: s, height: s }, { weight: 1.4, name: to.name }));
    els.push(dashed([trail(no - 1 + k, w, s * 0.8)], { x: b.x + s + 16, y: y + s * 0.1, width: w, height: s * 0.8 }, 6, 6, 2.2, "Line to trace", "#7d7d7d"));
  }
  return page(ctx, "tracing", els, { label: `Lines ${no}` });
}

function shapePage(ctx: Ctx, i: number): Page {
  const b = ctx.box;
  const [name, make] = SHAPES[i];
  const head = top(ctx, name[0].toUpperCase() + name.slice(1), `Trace the ${name}, then draw one on your own.`);
  const els = [...head.els];
  const big = b.width * 0.42;
  const y0 = head.y + 4;
  const at = (g: Geo, x: number, y: number, s: number, look: "trace" | "solid") => {
    const moved = place(g, s / 2, s / 2);
    els.push(look === "trace" ? dashed([moved], { x, y, width: s, height: s }, 6, 6, 2.2, "Trace", "#7d7d7d") : drawing({ w: s, h: s, shapes: [area(moved, "white")] }, { x, y, width: s, height: s }, { weight: 3, name }));
  };
  at(make(big * 0.45), b.x, y0, big, "solid");
  at(make(big * 0.45), b.x + b.width - big, y0, big, "trace");
  const cap = Math.min(50, b.width * 0.09);
  const ys = [b.y + b.height - cap * 3.2, b.y + b.height - cap * 1.5];
  const midY = y0 + big + 12;
  const room = ys[0] - 14 - midY;
  const s = Math.min((b.width - 36) / 4, room);
  if (s > 40) {
    const rows = Math.max(1, Math.floor(room / s));
    for (let r = 0; r < rows; r++) for (let k = 0; k < 4 - (r === rows - 1 ? 1 : 0); k++) at(make(s * 0.42), b.x + k * ((b.width - s) / 3), midY + (r * room) / rows, s, "trace");
  }
  els.push(...traceRow(name, b.x, ys[0], b.width, cap), ...traceRow(name, b.x, ys[1], b.width, cap, 99));
  return page(ctx, "tracing", els, { label: `Trace: ${name}` });
}

function tracingPages(ctx: Ctx, cfg: Cfg<"tracing">): Page[] {
  const n = activityCount(cfg);
  const themes = themesOf(cfg.themes);
  switch (cfg.what) {
    case "letters":
      // Past 26 pages, capitals and small letters get their own.
      return Array.from({ length: n }, (_, i) => (n > 26 ? letterPage(ctx, Math.floor(i / 2), i % 2 ? "lower" : "upper") : letterPage(ctx, i, "both")));
    case "numbers":
      return Array.from({ length: n }, (_, i) => numberPage(ctx, i + 1));
    case "shapes":
      return Array.from({ length: n }, (_, i) => shapePage(ctx, i));
    case "lines":
      return Array.from({ length: n }, (_, i) => linePage(ctx, i + 1, cast(themes, 10, cfg.seed + i)));
    case "words": {
      // Pictures and their names first, sight words after that.
      const per = 4;
      const named = cast(themes, 120, cfg.seed, new Set()).filter((s, i, all) => /^[A-Za-z]{2,9}$/.test(s.name) && all.findIndex((k) => k.name === s.name) === i);
      const sight = shuffle(createRng(cfg.seed), SIGHT_WORDS);
      return Array.from({ length: n }, (_, i) => {
        const subs = named.slice(i * per, i * per + per);
        if (subs.length === per) return wordPage(ctx, subs.map((s) => writable(s.name.toLowerCase())), subs, i + 1);
        const k = i - Math.floor(named.length / per);
        return wordPage(ctx, Array.from({ length: per }, (_, j) => sight[(k * per + j) % sight.length]), [], i + 1);
      });
    }
  }
}

/* -------------------------------- scissors -------------------------------- */

const SCISSORS = (x: number, y: number): Shape[] =>
  put([stroke("M0 0L-26 -9M0 0L-26 9", 1.4), area(oval(-32, -13, 8, 6, 20), "metal"), area(oval(-32, 13, 8, 6, -20), "metal"), stroke("M0 0L20 -7M0 0L20 7", 1.7), ink(oval(-1, 0, 2))], x, y, 0.62);

function scissorPages(ctx: Ctx, cfg: Cfg<"scissors">): Page[] {
  const n = activityCount(cfg);
  const b = full(ctx);
  const themes = themesOf(cfg.themes);
  const subs = cast(themes, Math.max(20, n), cfg.seed);
  const pages: Page[] = [];
  for (let i = 0; i < n; i++) {
    const kind = i % 4;
    const els: Element[] = [];
    let title = "";
    const inner = { ...ctx, box: b };
    if (kind === 0) {
      title = "Cut the Lines";
      const head = top(inner, title, "Cut along each dashed line to reach the picture.");
      els.push(...head.els);
      const rows = 5;
      const rh = (b.y + b.height - head.y) / rows;
      const s = Math.min(rh * 0.8, b.width * 0.18);
      for (let k = 0; k < rows; k++) {
        const y = head.y + k * rh + (rh - s) / 2;
        const w = b.width - s - 56;
        const to = subs[(i * 3 + k) % subs.length];
        els.push(drawing({ w: 40, h: 40, shapes: SCISSORS(24, 20) }, { x: b.x, y: y + s / 2 - 20, width: 40, height: 40 }, { weight: 1.2, name: "Scissors" }));
        els.push(dashed([trail(Math.floor(i / 4) + k, w, s * 0.7)], { x: b.x + 44, y: y + s * 0.15, width: w, height: s * 0.7 }, 9, 6, 1.8, "Cutting line"));
        els.push(drawing({ w: 200, h: 200, shapes: fit(to.draw(), 6, 6, 188, 188) }, { x: b.x + b.width - s, y, width: s, height: s }, { weight: 1.5, name: to.name }));
      }
    } else if (kind === 1) {
      title = "Cut the Shapes";
      const head = top(inner, title, "Color the shapes, then cut around each one.");
      els.push(...head.els);
      const cw = b.width / 2;
      const ch = (b.y + b.height - head.y) / 2;
      const s = Math.min(cw, ch) * 0.86;
      for (let k = 0; k < 4; k++) {
        const [, make] = SHAPES[(Math.floor(i / 4) * 4 + k) % SHAPES.length];
        const x = b.x + (k % 2) * cw + (cw - s) / 2;
        const y = head.y + Math.floor(k / 2) * ch + (ch - s) / 2;
        const pic = subs[(i + k) % subs.length];
        els.push(dashed([place(make(s * 0.48), s / 2, s / 2)], { x, y, width: s, height: s }, 9, 6, 1.8, "Cutting line"));
        els.push(drawing({ w: 200, h: 200, shapes: fit(pic.draw(), 6, 6, 188, 188) }, { x: x + s * 0.32, y: y + s * 0.34, width: s * 0.36, height: s * 0.36 }, { weight: 1.3, name: pic.name }));
      }
    } else if (kind === 2) {
      const sub = subs[i % subs.length];
      title = `Cut Out: ${sub.name}`;
      const head = top(inner, title, "Color it in, then cut along the dashed line.");
      els.push(...head.els);
      const h = b.y + b.height - head.y;
      const margin = 26;
      const shapes = fit(sub.draw(), margin, margin, b.width - margin * 2, h - margin * 2);
      els.push(drawing({ w: b.width, h, shapes }, { x: b.x, y: head.y, width: b.width, height: h }, { weight: 2.6, name: sub.name }));
      els.push(dashed([around(shapes, b.width, h, 17)], { x: b.x, y: head.y, width: b.width, height: h }, 9, 6, 1.8, "Cutting line"));
    } else {
      const sub = subs[i % subs.length];
      title = `Picture Puzzle: ${sub.name}`;
      const head = top(inner, title, "Color it, cut out the pieces, then put it back together.");
      els.push(...head.els);
      const h = b.y + b.height - head.y;
      const rng = createRng(cfg.seed + i);
      const scene = scenePage(rng, b.width, h, sub.draw(), { setting: settingOf(sub.key, themes), busy: 0.3 });
      els.push(drawing(scene, { x: b.x, y: head.y, width: b.width, height: h }, { weight: 2.2, name: sub.name }));
      const w = b.width;
      const cuts = i % 8 === 3 ? [open([[w / 2, 0], [w / 2, h]]), open([[0, h / 2], [w, h / 2]])] : [open([[w / 2, 0], [w / 2, h]]), open([[0, h / 3], [w, h / 3]]), open([[0, (h * 2) / 3], [w, (h * 2) / 3]])];
      els.push(dashed([boxGeo(0, 0, w, h), ...cuts], { x: b.x, y: head.y, width: w, height: h }, 9, 6, 2.2, "Cutting line"));
    }
    pages.push(page(ctx, "scissors", els, { hideNumber: true, label: title, generator: { kind: "scissors", seed: cfg.seed } }));
    if (cfg.blankBacks) pages.push(blankBack(ctx));
  }
  return pages;
}

/** A smooth line `gap` outside a drawing. */
function around(shapes: Shape[], w: number, h: number, space: number): Geo {
  const r = rasterize(shapes, w, h, 0.5);
  const away = fromOutline(r, outline(r));
  const wide = { ...r, top: Int16Array.from(r.top, (v, i) => (v >= 0 || away(((i % r.w) - 0.5) / r.s, (Math.floor(i / r.w) - 0.5) / r.s) < space ? 1 : -1)) };
  const line = outline(wide);
  // Average along the line so the pixels don't show.
  const m = line.length;
  const span = Math.min(9, Math.floor(m / 8));
  const pts = Array.from({ length: Math.ceil(m / 4) }, (_, j): Pt => {
    let x = 0;
    let y = 0;
    for (let d = -span; d <= span; d++) {
      const p = line[(j * 4 + d + m * 2) % m];
      x += p[0];
      y += p[1];
    }
    return [x / (span * 2 + 1), y / (span * 2 + 1)];
  });
  return polyGeo(pts, true);
}

/* ---------------------------------- entry --------------------------------- */

export function generateActivity(ctx: Ctx, cfg: ActivityConfig): { pages: Page[]; keys: Page[] } {
  switch (cfg.kind) {
    case "coloring-pages":
      return { pages: coloringPages(ctx, cfg), keys: [] };
    case "dot-to-dot":
      return dotToDotPages(ctx, cfg);
    case "color-by-number":
      return { pages: colorByNumberPages(ctx, cfg), keys: [] };
    case "i-spy":
      return iSpyPages(ctx, cfg);
    case "spot-difference":
      return spotDifferencePages(ctx, cfg);
    case "shadow-match":
      return shadowMatchPages(ctx, cfg);
    case "how-to-draw":
      return { pages: howToDrawPages(ctx, cfg), keys: [] };
    case "tracing":
      return { pages: tracingPages(ctx, cfg), keys: [] };
    case "scissors":
      return { pages: scissorPages(ctx, cfg), keys: [] };
  }
}

export const ACTIVITY_KINDS: ActivityKind[] = ["coloring-pages", "dot-to-dot", "color-by-number", "i-spy", "spot-difference", "shadow-match", "how-to-draw", "tracing", "scissors"];
export const isActivity = (cfg: { kind: string }): cfg is ActivityConfig => (ACTIVITY_KINDS as string[]).includes(cfg.kind);
