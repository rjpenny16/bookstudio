import { randInt, type Rng } from "@/lib/generators/rng";
import type { Pt } from "./path";
import { arc, area, blob, open, oval, petal, put, scallop, stroke, type Shape, type Tone } from "./shapes";

/** Flowers, leaves and sprigs. Heads are drawn around (0, 0) with radius 50; sprigs grow up from (0, 0), about 100 tall. */

const TAU = Math.PI * 2;
const ring = (n: number, f: (a: number, i: number) => Shape[]): Shape[] => Array.from({ length: n }, (_, i) => f((i * 360) / n - 90, i)).flat();
const at = (r: number, deg: number): Pt => [r * Math.cos((deg * Math.PI) / 180), r * Math.sin((deg * Math.PI) / 180)];
const ray = (r0: number, r1: number, deg: number) => open([at(r0, deg), at(r1, deg)]);

/** Even petals first, odd ones over them, so the overlap looks the same all the way round. */
function petals(n: number, len: number, wid: number, tone: Tone, opts: { off?: number; at?: number; round?: number; vein?: number; inner?: number } = {}): Shape[] {
  const one = (a: number): Shape[] => {
    const out = [area(petal(0, 0, len, wid, a, opts.at ?? 0.6, opts.round ?? 0.8), tone)];
    if (opts.inner) out.push(area(petal(0, 0, len * opts.inner, wid * opts.inner * 0.72, a, opts.at ?? 0.6, opts.round ?? 0.8), "light", 0.75));
    if (opts.vein) out.push(stroke(ray(len * 0.3, len * opts.vein, a), 0.7));
    return out;
  };
  const all = Array.from({ length: n }, (_, i) => ((i + (opts.off ?? 0)) * 360) / n - 90);
  return [...all.filter((_, i) => i % 2 === 0), ...all.filter((_, i) => i % 2)].flatMap(one);
}

export const FLOWERS: Record<string, () => Shape[]> = {
  daisy: () => [...petals(12, 50, 21, "petal", { round: 0.9, vein: 0.72 }), area(oval(0, 0, 14), "center"), area(oval(0, 0, 7), "center", 0.7)],
  cosmos: () => [...petals(8, 50, 33, "petal", { at: 0.72, round: 1, vein: 0.7 }), area(scallop(0, 0, 10, 10, 9, 0.24), "center"), area(oval(0, 0, 4), "center", 0.7)],
  poppy: () => [
    ...[45, 225, 135, 315].flatMap((a) => [area(petal(0, 0, 50, 62, a, 0.66, 1), "petal"), stroke(ray(18, 36, a), 0.7), stroke(ray(18, 33, a - 16), 0.7), stroke(ray(18, 33, a + 16), 0.7)]),
    area(oval(0, 0, 14.5), "center"),
    ...ring(8, (a) => [stroke(ray(4, 11, a), 0.7)]),
    area(oval(0, 0, 4), "center", 0.7),
  ],
  dahlia: () => [...petals(16, 50, 17, "petal", { round: 0.3, at: 0.6 }), ...petals(16, 40, 14, "petal2", { off: 0.5, round: 0.3, at: 0.6 }), ...petals(12, 28, 13, "petal", { round: 0.3, at: 0.6 }), ...petals(8, 17, 11, "petal2", { off: 0.5, round: 0.3 }), area(oval(0, 0, 5.5), "center")],
  sunflower: () => [...petals(18, 50, 15, "sun", { round: 0.1, at: 0.55 }), ...petals(18, 42, 14, "sun", { off: 0.5, round: 0.1, at: 0.55 }), area(oval(0, 0, 24), "center"), ...ring(14, (a) => [area(oval(...at(18, a), 3.4), "center", 0.65)]), ...ring(8, (a) => [area(oval(...at(10, a), 3.4), "center", 0.65)]), area(oval(0, 0, 4), "center", 0.65)],
  rose: () => {
    const out: Shape[] = [...petals(5, 50, 58, "petal", { at: 0.68, round: 1 }), ...petals(5, 39, 45, "petal2", { at: 0.68, round: 1, off: 0.5 })];
    // Wrapped center: nested crescents turning inwards.
    out.push(area(oval(0, 0, 22), "petal"));
    for (const [r, a] of [
      [17.5, 20],
      [13, 150],
      [8.6, 280],
    ])
      out.push(stroke(arc(0, 0, r, r, a, a + 285), 0.8));
    out.push(area(oval(0, 0, 4.2), "center", 0.8));
    return out;
  },
  peony: () => [...ring(1, () => [area(scallop(0, 0, 45, 45, 9, 0.18), "petal")]), ...petals(7, 40, 36, "petal2", { at: 0.7, round: 1 }), ...petals(6, 29, 28, "petal", { at: 0.7, round: 1, off: 0.5 }), ...petals(5, 18, 20, "petal2", { at: 0.7, round: 1 }), area(oval(0, 0, 6), "center")],
  hibiscus: () => [...petals(5, 50, 50, "petal", { at: 0.7, round: 1, vein: 0.82 }), ...ring(5, (a) => [stroke(ray(16, 34, a - 14), 0.7), stroke(ray(16, 34, a + 14), 0.7)]), area(oval(0, 0, 8.5), "petal2"), area(petal(0, 0, 34, 9, -30, 0.7, 0.8), "center"), ...[14, 20, 26, 32].map((r, i) => area(oval(at(r, -30)[0] + (i % 2 ? 3.6 : -3.6) * 0.5, at(r, -30)[1] + (i % 2 ? 3.6 : -3.6), 2.8), "center", 0.7))],
  blossom: () => [...petals(5, 50, 46, "petal", { at: 0.68, round: 1 }), ...ring(5, (a) => [stroke(ray(6, 25, a + 36), 0.7), area(oval(...at(27, a + 36), 3), "center", 0.7), stroke(ray(6, 22, a), 0.7), area(oval(...at(24, a), 3), "center", 0.7)]), area(oval(0, 0, 7), "center")],
  aster: () => [...petals(10, 50, 27, "petal", { at: 0.62, round: 0.4, inner: 0.7 }), area(scallop(0, 0, 13, 13, 10, 0.2), "center"), ...ring(6, (a) => [area(oval(...at(6.6, a), 2.5), "center", 0.65)])],
};

export type FlowerName = keyof typeof FLOWERS;
export const FLOWER_NAMES = Object.keys(FLOWERS);

const leaf = (x: number, y: number, len: number, wid: number, a: number, tone: Tone = "leaf", veins = true): Shape[] => {
  const p = (t: number, s: number): Pt => {
    const r = (a * Math.PI) / 180;
    const ox = len * t;
    const oy = s;
    return [x + ox * Math.cos(r) - oy * Math.sin(r), y + ox * Math.sin(r) + oy * Math.cos(r)];
  };
  return [
    area(petal(x, y, len, wid, a, 0.48, 0.05), tone),
    stroke(open([p(0.06, 0), p(0.86, 0)]), 0.7),
    ...(veins ? [0.28, 0.46, 0.64].flatMap((t) => [stroke(open([p(t, 0), p(t + 0.13, wid * 0.3 * (1.15 - t))]), 0.6), stroke(open([p(t, 0), p(t + 0.13, -wid * 0.3 * (1.15 - t))]), 0.6)]) : []),
  ];
};

export const SPRIGS: Record<string, () => Shape[]> = {
  laurel: () => [
    stroke("M0 0C3 -30 -2 -60 0 -84", 1),
    ...[14, 32, 50, 66].flatMap((y, i) => [...leaf(0, -y, 32 - i * 3, 15 - i, -38, "leaf", false), ...leaf(0, -y, 32 - i * 3, 15 - i, -142, "leaf", false)]),
    ...leaf(0, -80, 24, 12, -90, "leaf", false),
  ],
  eucalyptus: () => [
    stroke("M0 0C-4 -30 5 -60 0 -88", 1),
    ...[16, 34, 52, 69].flatMap((y, i) => [area(oval(-13 + i, -y - 3, 12.5 - i * 1.4, 10.5 - i, 14), "leaf"), area(oval(13 - i, -y - 9, 12.5 - i * 1.4, 10.5 - i, -14), "leaf"), stroke(`M0 ${-y}L${-16 + i * 2} ${-y - 3}M0 ${-y - 6}L${16 - i * 2} ${-y - 9}`, 0.6)]),
    area(oval(0, -92, 7, 8.5), "leaf"),
  ],
  leaf: () => leaf(0, 0, 100, 42, -90),
  monstera: () => [
    area("M0 0C-10 -8 -44 -4 -50 -30C-40 -30 -34 -32 -28 -36C-38 -34 -48 -40 -48 -56C-38 -54 -32 -54 -26 -56C-36 -58 -42 -68 -38 -80C-22 -78 -8 -90 0 -104C8 -90 22 -78 38 -80C42 -68 36 -58 26 -56C32 -54 38 -54 48 -56C48 -40 38 -34 28 -36C34 -32 40 -30 50 -30C44 -4 10 -8 0 0Z", "leaf"),
    stroke("M0 -2V-88M0 -20L-26 -22M0 -20L26 -22M0 -42L-30 -46M0 -42L30 -46M0 -62L-24 -70M0 -62L24 -70", 0.7),
  ],
  fern: () => [stroke("M0 0V-92", 1), ...Array.from({ length: 8 }, (_, i) => [...leaf(0, -10 - i * 10, 30 - i * 2.6, 10 - i * 0.6, -32, "leaf", false).slice(0, 1), ...leaf(0, -10 - i * 10, 30 - i * 2.6, 10 - i * 0.6, -148, "leaf", false).slice(0, 1)]).flat(), area(petal(0, -88, 14, 7, -90), "leaf")],
  berries: () => [
    stroke("M0 0C2 -24 -2 -44 0 -66M0 -20L-19 -38M0 -20L19 -42M0 -42L-17 -62M0 -42L18 -66M0 -62V-80", 1),
    ...[
      [-22, -43],
      [22, -47],
      [-20, -68],
      [21, -72],
      [0, -88],
    ].flatMap(([x, y]) => [area(oval(x, y, 8.6), "accent"), stroke(arc(x, y, 5, 5, 200, 280), 0.6)]),
    ...leaf(0, -6, 26, 12, -28, "leaf", false),
    ...leaf(0, -6, 26, 12, -152, "leaf", false),
  ],
  lavender: () => [
    stroke("M0 0V-50", 1),
    ...leaf(0, -4, 34, 8, -62, "leaf", false).slice(0, 1),
    ...leaf(0, -4, 34, 8, -118, "leaf", false).slice(0, 1),
    ...[0, 1, 2, 3, 4].flatMap((i) => [area(petal(0, -36 - i * 12, 17 - i * 1.6, 11 - i * 0.7, -34, 0.6, 0.8), "petal"), area(petal(0, -36 - i * 12, 17 - i * 1.6, 11 - i * 0.7, -146, 0.6, 0.8), "petal"), area(petal(0, -34 - i * 12, 15 - i, 10 - i * 0.7, -90, 0.6, 0.8), "petal")]),
  ],
  tulip: () => [
    area("M-1.8 0V-52H1.8V0Z", "stem"),
    area(petal(0, -2, 56, 17, -66, 0.45, 0), "leaf"),
    area(petal(0, -2, 48, 16, -116, 0.45, 0), "leaf"),
    area("M-19 -76C-25 -58 -18 -46 0 -46C18 -46 25 -58 19 -76C16 -90 20 -98 22 -102C12 -98 8 -94 6 -90L0 -104L-6 -90C-8 -94 -12 -98 -22 -102C-20 -98 -16 -90 -19 -76Z", "petal"),
    area(petal(0, -46, 54, 25, -90, 0.5, 0.15), "petal2"),
  ],
  bud: () => [area("M-1.6 0V-54H1.6V0Z", "stem"), area(blob(0, -68, 14, 19, 0.1), "petal"), stroke("M-6 -84C-9 -72 -7 -60 0 -52C7 -60 9 -72 6 -84", 0.7), area(petal(0, -48, 24, 11, -58, 0.5, 0), "leaf"), area(petal(0, -48, 24, 11, -122, 0.5, 0), "leaf"), ...leaf(0, -14, 30, 13, -36, "leaf", false)],
};
export const SPRIG_NAMES = Object.keys(SPRIGS);

/** Simple blossoms for small spots, where a detailed bloom would print as a dark smudge. */
const MINIS: Array<() => Shape[]> = [
  () => [...petals(5, 50, 48, "petal", { at: 0.66, round: 1 }), area(oval(0, 0, 13), "center")],
  () => [...petals(8, 50, 30, "petal2", { at: 0.66, round: 1 }), area(oval(0, 0, 16), "center")],
  () => [...petals(6, 50, 36, "petal", { at: 0.6, round: 0.4 }), area(oval(0, 0, 13), "center")],
  () => [area(scallop(0, 0, 40, 40, 6, 0.3), "petal2"), area(oval(0, 0, 18), "center")],
];

/** A bloom of radius `r`. Below `simpleBelow` it is drawn as a plain blossom. */
export const flower = (name: FlowerName, x: number, y: number, r: number, rot = 0, simpleBelow = 0): Shape[] => put(r < simpleBelow ? MINIS[FLOWER_NAMES.indexOf(name) % MINIS.length]() : FLOWERS[name](), x, y, r / 50, rot);
/** A sprig from (x, y) growing `len` long in direction `a` (degrees, -90 = up). */
export const sprig = (name: string, x: number, y: number, len: number, a = -90, flip = false): Shape[] => put(SPRIGS[name](), x, y, ((flip ? -1 : 1) * len) / 100, flip ? -(a + 90) : a + 90);

/** `count` different flower kinds, so neighbours in a drawing differ. */
export function pick<T>(rng: Rng, items: T[], count: number): T[] {
  const pool = items.slice();
  const out: T[] = [];
  while (out.length < count) {
    if (!pool.length) pool.push(...items);
    out.push(pool.splice(randInt(rng, 0, pool.length - 1), 1)[0]);
  }
  return out;
}

export interface Disc {
  x: number;
  y: number;
  r: number;
}

/**
 * Pack discs of falling sizes into a box, never overlapping, largest first.
 * `inside` limits where centers may go. Deterministic for a given rng.
 */
export function pack(rng: Rng, w: number, h: number, sizes: Array<{ r: number; n: number }>, opts: { gap?: number; bleed?: number; taken?: Disc[]; inside?: (x: number, y: number, r: number) => boolean } = {}): Disc[] {
  const { gap = 4, bleed = 0, taken = [], inside } = opts;
  const out: Disc[] = [];
  for (const { r, n } of sizes) {
    let misses = 0;
    let placed = 0;
    while (placed < n && misses < 900) {
      const x = -bleed + r * (bleed ? 0 : 1) + rng() * (w + bleed * 2 - (bleed ? 0 : r * 2));
      const y = -bleed + r * (bleed ? 0 : 1) + rng() * (h + bleed * 2 - (bleed ? 0 : r * 2));
      const clear = (d: Disc) => Math.hypot(d.x - x, d.y - y) >= d.r + r + gap;
      if ((!inside || inside(x, y, r)) && out.every(clear) && taken.every(clear)) {
        out.push({ x, y, r });
        placed++;
        misses = 0;
      } else misses++;
    }
  }
  return out;
}

export const turn = (rng: Rng) => (rng() * TAU * 180) / Math.PI;
