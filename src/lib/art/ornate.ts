import { randInt, shuffle, type Rng } from "@/lib/generators/rng";
import { head, type Critter } from "./critters";
import { FLOWER_NAMES, flower, pack, pick, sprig, SPRIG_NAMES, turn, type Disc } from "./flowers";

/** Smallest radius a detailed bloom still colors well at; smaller ones are drawn as simple blossoms. */
const fine = (detail: number) => 40 - detail * 18;
import type { Pt } from "./path";
import { arc, area, type Art, box, clip, fit, heart, open, oval, ovalClip, petal, poly, put, rectClip, scallop, type Shape, shapeBounds, softStar, star, stroke, type Tone, wave } from "./shapes";

/** Detailed pages: mandalas, bouquets, wreaths, flower fields and all-over patterns. */

const rad = (d: number) => (d * Math.PI) / 180;
const around = (n: number, one: (i: number) => Shape[], off = 0): Shape[] => Array.from({ length: n }, (_, i) => put(one(i), 0, 0, 1, ((i + off) * 360) / n - 90)).flat();
const FILLS: Tone[] = ["petal", "accent2", "petal2", "sun", "accent", "leaf", "water"];

/* --------------------------------- mandala -------------------------------- */

type Ring = (n: number, a: number, b: number, tone: Tone, tone2: Tone) => Shape[];

/** Room each of n motifs has at radius r. */
const room = (n: number, r: number) => 2 * r * Math.sin(Math.PI / n);

const RINGS: Record<string, Ring> = {
  lotus: (n, a, b, t1, t2) => {
    const len = b - a;
    const w = Math.min(room(n, a + len * 0.5) * 1.02, len * 1.15);
    return [
      ...around(n, () => [area(petal(a, 0, len, w, 0, 0.5, 0.05), t2)], 0.5),
      ...around(n, () => [area(petal(a, 0, len * 0.94, w, 0, 0.5, 0.05), t1), area(petal(a, 0, len * 0.66, w * 0.58, 0, 0.5, 0.05), "light", 0.8), stroke(open([[a + len * 0.16, 0], [a + len * 0.44, 0]]), 0.7)]),
    ];
  },
  drops: (n, a, b, t1, t2) => {
    const len = b - a;
    const w = Math.min(room(n, a + len * 0.62) * 0.94, len * 1.05);
    return [area(oval(0, 0, (a + b) / 2), t2), ...around(n, () => [area(petal(a, 0, len, w, 0, 0.64, 0.85), t1), area(oval(a + len * 0.64, 0, Math.min(w * 0.24, len * 0.2)), "light", 0.8)])];
  },
  arches: (n, a, b, t1, t2) => {
    const len = b - a;
    const w = Math.min(room(n, a + len * 0.55) * 0.99, len * 1.25);
    return around(n, () => [area(petal(a, 0, len, w, 0, 0.58, 1), t1), area(petal(a, 0, len * 0.78, w * 0.74, 0, 0.58, 1), t2, 0.85), area(petal(a, 0, len * 0.54, w * 0.48, 0, 0.58, 1), "light", 0.8)]);
  },
  beads: (n, a, b, t1, t2) => {
    const r = (b - a) / 2;
    const m = Math.max(n, Math.floor((2 * Math.PI * (a + r)) / (r * 2.3) / n) * n);
    return [area(oval(0, 0, b), t2), ...around(m, () => [area(oval(a + r, 0, Math.min(r * 0.74, room(m, a + r) * 0.44)), t1)])];
  },
  zigzag: (n, a, b, t1, t2) => {
    const m = n;
    const pts: Pt[] = Array.from({ length: m * 2 }, (_, i) => {
      const q = i % 2 ? a + (b - a) * 0.12 : b - (b - a) * 0.1;
      const t = rad((i * 180) / m - 90);
      return [q * Math.cos(t), q * Math.sin(t)];
    });
    return [area(oval(0, 0, b), t2), area(poly(pts), t1), ...around(m, () => [area(oval(b - (b - a) * 0.3, 0, Math.min((b - a) * 0.13, room(m, b) * 0.15)), "light", 0.7)], 0.5)];
  },
  leaves: (n, a, b, t1, t2) => {
    const len = b - a;
    const w = Math.min(room(n, a + len * 0.6) * 0.5, len * 0.5);
    const tilt = Math.min(24, 200 / n);
    const one = (s: number): Shape[] => put([area(petal(0, 0, len * 0.98, w, 0, 0.5, 0.05), t1), stroke(open([[len * 0.12, 0], [len * 0.78, 0]]), 0.7)], a, 0, 1, s * tilt);
    return [...around(n, () => [area(petal(a, 0, len * 0.86, w * 0.9, 0, 0.6, 0.5), t2), area(oval(a + len * 0.6, 0, w * 0.16), "light", 0.7)], 0.5), ...around(n, () => [...one(-1), ...one(1)])];
  },
  hearts: (n, a, b, t1, t2) => {
    const r = Math.min((b - a) * 0.46, room(n, (a + b) / 2) * 0.44);
    const m = (a + b) / 2;
    return [area(oval(0, 0, b), t2), ...around(n, () => [area(heart(m, 0, r, 90), t1), area(heart(m, 0, r * 0.56, 90), "light", 0.8)]), ...around(n, () => [area(oval(b - (b - a) * 0.3, 0, Math.min(room(n, b) * 0.09, (b - a) * 0.13)), t1, 0.8)], 0.5)];
  },
  fans: (n, a, b, t1, t2) => {
    const len = b - a;
    const w = Math.min(room(n, a + len * 0.62), len * 1.25);
    return [area(oval(0, 0, a + len * 0.6), t2), ...around(n, () => [area(petal(a - len * 0.1, 0, len * 1.08, w, 0, 0.72, 1), t1), ...[-0.3, 0, 0.3].map((k) => stroke(open([[a + len * 0.08, k * w * 0.14], [a + len * 0.72, k * w * 0.86]]), 0.7)), area(petal(a - len * 0.1, 0, len * 0.42, w * 0.44, 0, 0.72, 1), "light", 0.8)])];
  },
  points: (n, a, b, t1, t2) => {
    const len = b - a;
    const w = Math.min(room(n, a + len * 0.2), len * 1.1);
    const tri = (k: number, o: number): Pt[] => [
      [a + o, -w * 0.5 * k],
      [a + len * (0.28 + 0.72 * k), 0],
      [a + o, w * 0.5 * k],
      [a - len * 0.1, 0],
    ];
    return [...around(n, () => [area(petal(a, 0, len * 0.86, w * 0.9, 0, 0.55, 0.6), t2), stroke(open([[a + len * 0.3, 0], [a + len * 0.62, 0]]), 0.7)], 0.5), ...around(n, () => [area(poly(tri(1, len * 0.16)), t1), area(poly(tri(0.58, len * 0.16)), "light", 0.8), area(oval(a + len * 0.28, 0, w * 0.1), t1, 0.7)])];
  },
  scallops: (n, a, b, t1, t2) => {
    const m = n;
    const mid = (a + b) / 2;
    return [area(scallop(0, 0, a + (b - a) * 0.72, a + (b - a) * 0.72, m, ((b - a) * 0.3) / b, -90), t1), ...around(m, () => [area(oval(a + (b - a) * 0.72, 0, Math.min(room(m, mid) * 0.2, (b - a) * 0.17)), "light", 0.75)], 0.5), area(oval(0, 0, a + (b - a) * 0.42), t2)];
  },
};
const RING_NAMES = Object.keys(RINGS);

/** One mandala of radius `R` around (0, 0). `detail` from 0 (few big shapes) to 1 (many small ones). */
export function mandala(rng: Rng, R: number, detail = 0.6): Shape[] {
  const n = [8, 8, 10, 12, 12, 16][Math.min(5, Math.floor(rng() * (2.4 + detail * 3.6)))];
  const count = Math.round(4 + detail * 3);
  const kinds = pick(rng, RING_NAMES, count);
  // Bands (beads, zigzag, scallops) are thin; petal rings are tall.
  const tall = (k: string) => !["beads", "zigzag", "scallops"].includes(k);
  // The outermost ring should have an interesting silhouette.
  const lead = kinds.findIndex((k) => ["lotus", "leaves", "points", "arches", "fans", "drops"].includes(k));
  if (lead > 0) [kinds[0], kinds[lead]] = [kinds[lead], kinds[0]];
  for (let i = 1; i < kinds.length - 1; i++) if (!tall(kinds[i]) && !tall(kinds[i - 1])) [kinds[i], kinds[i + 1]] = [kinds[i + 1], kinds[i]];
  const core = R * (0.12 + rng() * 0.05);
  const weights = kinds.map((k) => (tall(k) ? 1.5 + rng() * 0.6 : 0.62 + rng() * 0.2));
  const total = weights.reduce((x, y) => x + y, 0);
  const tones = shuffle(rng, FILLS);
  const out: Shape[] = [];
  let b = R;
  kinds.forEach((k, i) => {
    const a = b - ((R - core) * weights[i]) / total;
    // As many motifs as keep each one a little taller than wide, in step with the symmetry.
    const fit = (Math.PI * (a + b)) / ((b - a) * 0.86);
    const m = fit < n * 0.75 && n % 2 === 0 ? Math.max(6, n / 2) : Math.max(1, Math.round(fit / n)) * n;
    out.push(area(oval(0, 0, a + (b - a) * 0.12), tones[(i + 2) % tones.length]), ...RINGS[k](m, a, b, tones[i % tones.length], tones[(i + 3) % tones.length]));
    b = a;
  });
  const c = n >= 12 ? 8 : n;
  out.push(area(oval(0, 0, core * 1.04), "light"), ...around(c, () => [area(petal(0, 0, core * 0.92, (core * 4.6) / c, 0, 0.62, 0.7), tones[0])]), area(oval(0, 0, core * 0.27), "center"));
  return out;
}

/* ---------------------------------- pages --------------------------------- */

const frame = (w: number, h: number): Pt[] => rectClip(0, 0, w, h);
/** Border drawn over a full-page design that is cut at its edge. */
const edge = (w: number, h: number): Shape => ({ ...stroke(box(0, 0, w, h), 1.15) });

/** A big mandala with quarter mandalas or sprigs in the corners. */
export function mandalaPage(rng: Rng, w: number, h: number, detail: number): Art {
  const R = Math.min(w, h) / 2;
  const main = put(mandala(rng, R * 0.985, detail), w / 2, h / 2);
  const style = rng();
  if (style < 0.3 || h - w < 40) return { w, h, shapes: main };
  if (style < 0.65) {
    const q = mandala(rng, R * 0.62, detail * 0.7);
    const corners = [
      [0, 0],
      [w, 0],
      [w, h],
      [0, h],
    ].flatMap(([x, y]) => put(q, x, y));
    return { w, h, shapes: [...clip([...corners, ...main], frame(w, h)), edge(w, h)] };
  }
  const name = pick(rng, ["leaf", "eucalyptus", "berries"], 1)[0];
  const f = pick(rng, FLOWER_NAMES, 1)[0];
  const s = Math.min(1, (h - w) / 200 + 0.35);
  const corner: Shape[] = [...sprig(name, 8, 8, 96 * s, 4), ...sprig(name, 8, 8, 96 * s, 86, true), ...sprig(name, 10, 10, 78 * s, 45), ...flower(f, 25 * s, 25 * s, 27 * s, 10, fine(detail))];
  const four = [...corner, ...put(corner, w, 0, -1), ...put(corner, 0, h, 1, 0, -1), ...put(corner, w, h, -1, 0, -1)];
  return { w, h, shapes: [...clip(four, frame(w, h)), ...main] };
}

const VASES: Array<(t: Tone) => Shape[]> = [
  (t) => [area("M-46 0C-40 30 -78 60 -78 108C-78 150 -50 166 0 166C50 166 78 150 78 108C78 60 40 30 46 0Z", t), stroke("M-76 92C-40 104 40 104 76 92M-76 122C-40 134 40 134 76 122", 0.9), ...[-54, -27, 0, 27, 54].map((x) => area(oval(x, 115 - Math.abs(x) / 9, 7.5), "light", 0.85)), area(box(-54, -8, 108, 16, 8), t)],
  (t) => [area("M-52 8C-62 14 -66 24 -66 36V146C-66 160 -58 166 -46 166H46C58 166 66 160 66 146V36C66 24 62 14 52 8Z", "glass"), area(box(-54, -8, 108, 18, 5), t), stroke("M-44 -8V10M-22 -8V10M0 -8V10M22 -8V10M44 -8V10", 0.6), area("M-66 60H66V146C66 160 58 166 46 166H-46C-58 166 -66 160 -66 146Z", "water", 0.8), area(heart(0, 110, 24), "light")],
  (t) => [area("M-50 0H50L36 150C34 162 26 166 14 166H-14C-26 166 -34 162 -36 150Z", t), stroke("M-47 34H47M-43 74H43M-39 116H39", 0.9), ...[-28, 0, 28].flatMap((x) => [area(softStar(x, 55, 11.5), "sun", 0.8), area(poly([[x * 0.86, 82], [x * 0.86 + 9, 95], [x * 0.86, 108], [x * 0.86 - 9, 95]]), "light", 0.8)])],
  (t) => [stroke("M58 34C96 22 104 78 62 96", 1.5), area("M-54 0H58L66 120C66 150 48 166 30 166H-30C-48 166 -66 150 -66 120Z", t), area("M-54 0C-72 -8 -74 -20 -70 -26C-58 -18 -40 -14 -20 -12H50C58 -12 60 -4 58 4H-50Z", t), stroke(wave(-60, 62, 52, 20, 7), 0.9), stroke(wave(-62, 64, 74, 20, 7), 0.9), ...[-36, 0, 36].map((x) => area(oval(x, 112, 9), "light", 0.8))],
];

/** Flowers in a vase or jug, filling the page. */
export function bouquetPage(rng: Rng, w: number, h: number, detail: number): Art {
  const kinds = pick(rng, FLOWER_NAMES, 4);
  const greens = pick(rng, SPRIG_NAMES, 4);
  const vase = VASES[randInt(rng, 0, VASES.length - 1)](FILLS[randInt(rng, 0, 3)]);
  const vs = Math.min(1.12, (h * 0.27) / 166);
  const vy = h - 166 * vs - 14;
  const cx = w / 2;
  const rx = w * 0.47;
  const ry = (vy - 8) / 2;
  const cy = vy - ry + 14;
  const shapes: Shape[] = [];
  // Greenery fans out from the neck of the vase, behind everything.
  const fan = 11 + Math.round(detail * 4);
  for (let i = 0; i < fan; i++) {
    const a = -188 + (i * 196) / (fan - 1);
    const reach = Math.hypot(rx * Math.cos(rad(a)), (ry * 2 - 10) * Math.sin(rad(a))) * (i % 2 ? 0.97 : 0.9);
    shapes.push(...sprig(greens[i % greens.length], cx + Math.cos(rad(a)) * reach * 0.42, vy - 6 + Math.sin(rad(a)) * reach * 0.42, reach * 0.57, a, a < -90));
  }
  const big = Math.min(w * 0.17, 88) * (1.12 - detail * 0.3);
  const inside = (x: number, y: number, r: number) => ((x - cx) / (rx - r * 0.55)) ** 2 + ((y - cy) / (ry - r * 0.55)) ** 2 <= 1 && y < vy + 4 && Math.abs(x - cx) > -1;
  const heads = pack(rng, w, vy + 40, [{ r: big, n: 5 }, { r: big * 0.72, n: 6 }, { r: big * 0.48, n: 9 }, { r: big * 0.3, n: 10 }], { gap: -6, inside });
  heads.sort((p, q) => p.r - q.r || p.y - q.y);
  shapes.push(...put(vase, cx, vy, vs));
  for (const [i, d] of heads.entries()) {
    // Leaves tucked under each larger bloom.
    if (d.r > big * 0.45) for (const a of [randInt(rng, 20, 70), randInt(rng, 110, 160), randInt(rng, 200, 250), randInt(rng, 290, 340)]) shapes.push(...sprig("leaf", d.x, d.y, d.r * 1.34, a));
    shapes.push(...flower(kinds[i % kinds.length], d.x, d.y, d.r, turn(rng), fine(detail)));
  }
  return { w, h, shapes: clip(shapes, frame(w, h)) };
}

/** Flowers packed edge to edge with leaves between. */
export function gardenPage(rng: Rng, w: number, h: number, detail: number): Art {
  const kinds = pick(rng, FLOWER_NAMES, 6);
  const big = Math.min(w, h) * (0.24 - detail * 0.08);
  const heads = pack(rng, w, h, [{ r: big, n: 5 }, { r: big * 0.76, n: 8 }, { r: big * 0.52, n: 16 }, { r: big * 0.34, n: 30 }], { gap: 3, bleed: big * 0.35 });
  const shapes: Shape[] = [];
  for (const d of [...heads].sort((p, q) => p.r - q.r)) {
    const n = d.r > big * 0.6 ? 7 : 5;
    const off = turn(rng);
    for (let i = 0; i < n; i++) shapes.push(...sprig("leaf", d.x, d.y, d.r * (1.5 + rng() * 0.25), off + (i * 360) / n));
  }
  heads.forEach((d, i) => shapes.push(...flower(kinds[i % kinds.length], d.x, d.y, d.r, turn(rng), fine(detail))));
  return { w, h, shapes: [...clip(shapes, frame(w, h)), edge(w, h)] };
}

/** A ring of flowers and leaves with something in the middle. */
export function wreath(rng: Rng, R: number, inner: number, detail: number): Shape[] {
  const mid = (R + inner) / 2;
  const thick = R - inner;
  const kinds = pick(rng, FLOWER_NAMES, 3);
  const greens = pick(rng, detail > 0.5 ? ["laurel", "eucalyptus", "fern", "leaf", "berries"] : ["leaf", "eucalyptus", "berries"], 2);
  const shapes: Shape[] = [];
  const n = Math.max(14, Math.round((2 * Math.PI * mid) / (thick * 0.46)));
  for (let i = 0; i < n; i++) {
    const a = (i * 360) / n;
    const out = i % 2 === 0;
    const r = mid;
    shapes.push(...sprig(greens[i % 2], r * Math.cos(rad(a)), r * Math.sin(rad(a)), thick * (out ? 0.62 : 0.56), a + (out ? 38 : 142), !out));
  }
  const m = Math.max(6, Math.round((2 * Math.PI * mid) / (thick * (1.24 - detail * 0.2)) / 2) * 2);
  const off = turn(rng);
  const at = (i: number, k = 0): Disc => ({ x: (mid + k) * Math.cos(rad(off + (i * 360) / m)), y: (mid + k) * Math.sin(rad(off + (i * 360) / m)), r: 0 });
  for (let i = 0; i < m; i++) {
    const p = at(i + 0.5, (i % 2 ? 1 : -1) * thick * 0.1);
    shapes.push(...flower(kinds[2], p.x, p.y, thick * 0.2, turn(rng), fine(detail)));
  }
  for (let i = 0; i < m; i++) {
    const p = at(i);
    shapes.push(...flower(kinds[i % 2], p.x, p.y, thick * (i % 2 ? 0.36 : 0.47), turn(rng), fine(detail)));
  }
  return shapes;
}

/** Wreath page. `middle` is drawn inside the ring; by default a small mandala or a heart. */
export function wreathPage(rng: Rng, w: number, h: number, detail: number, middle?: Shape[]): Art {
  const R = Math.min(w, h) / 2;
  const inner = R * 0.6;
  const ring = put(wreath(rng, R * 0.93, inner, detail), w / 2, h / 2);
  const mid = middle ? fit(middle, w / 2 - inner * 0.8, h / 2 - inner * 0.8, inner * 1.6, inner * 1.6) : put(mandala(rng, inner * 0.86, detail * 0.5), w / 2, h / 2);
  const shapes = [...ring, ...mid];
  if (h - w > 60) {
    // Fill the space above and below on a tall page.
    const f = pick(rng, FLOWER_NAMES, 1)[0];
    const s = Math.min(1, (h - w) / 220 + 0.2);
    const corner = [...sprig("leaf", 30 * s, 30 * s, 80 * s, 4), ...sprig("leaf", 30 * s, 30 * s, 80 * s, 86), ...sprig("berries", 30 * s, 30 * s, 72 * s, 45), ...flower(f, 32 * s, 32 * s, 31 * s, 0, fine(detail))];
    shapes.unshift(...corner, ...put(corner, w, 0, -1), ...put(corner, 0, h, 1, 0, -1), ...put(corner, w, h, -1, 0, -1));
  }
  return { w, h, shapes: clip(shapes, frame(w, h)) };
}

/** An animal's face inside a flower wreath. */
export function portrait(c: Critter, rng: Rng): Shape[] {
  const crown = [-34, -17, 0, 17, 34].flatMap((x, i) => flower(FLOWER_NAMES[(i * 3 + randInt(rng, 0, 3)) % FLOWER_NAMES.length], x, -44 + (x * x) / 95, i % 2 ? 10 : 13, i * 40, 99));
  return [...head(c), ...crown];
}

/** An animal's face in the middle of a mandala. */
export function haloPage(rng: Rng, w: number, h: number, detail: number, face: Shape[]): Art {
  const page = mandalaPage(rng, w, h, detail);
  const R = Math.min(w, h) / 2;
  const f = fit(face, w / 2 - R * 0.46, h / 2 - R * 0.46, R * 0.92, R * 0.92);
  return { w, h, shapes: [...page.shapes, area(scallop(w / 2, h / 2, R * 0.53, R * 0.53, 20, 0.1), "petal2"), area(oval(w / 2, h / 2, R * 0.5), "light"), ...f] };
}

/** A subject in a scalloped frame set into a page of flowers or pattern. */
export function framedPage(rng: Rng, page: Art, subject: Shape[]): Art {
  const { w, h } = page;
  const b = shapeBounds(subject);
  const long = (b.x1 - b.x0) / (b.y1 - b.y0);
  const rx = w * (long > 1.15 ? 0.4 : 0.35);
  const ry = Math.min(h * 0.36, rx * (long > 1.15 ? 0.92 : 1.18));
  const n = randInt(rng, 9, 12) * 2;
  const fw = rx * 1.36;
  const fh = ry * 1.44;
  return { w, h, shapes: [...page.shapes, area(scallop(w / 2, h / 2, rx * 1.12, ry * 1.12, n, 0.09), "petal2"), area(oval(w / 2, h / 2, rx * 1.04, ry * 1.04), "accent2"), area(oval(w / 2, h / 2, rx, ry), "light"), ...fit(subject, w / 2 - fw / 2, h / 2 - fh / 2, fw, fh)] };
}

/* --------------------------------- patterns ------------------------------- */

type Tile = (s: number, t: Tone[]) => Shape[];
/** Quilt blocks, `s` wide from (0, 0). */
const TILES: Tile[] = [
  (s, t) => [area(box(0, 0, s, s), t[0]), ...[0, 1, 2, 3].flatMap((i) => put([area(poly([[0, 0], [s / 2, 0], [0, s / 2]].map(([x, y]) => [x - s / 2, y - s / 2] as Pt)), t[1])], s / 2, s / 2, 1, i * 90)), area(poly([[s / 2, s * 0.2], [s * 0.8, s / 2], [s / 2, s * 0.8], [s * 0.2, s / 2]]), t[2]), area(oval(s / 2, s / 2, s * 0.12), "light")],
  (s, t) => [area(box(0, 0, s, s), "light"), ...[4, 3, 2, 1].map((k, i) => area(box(s / 2 - (s * k) / 9, s / 2 - (s * k) / 9, (s * 2 * k) / 9, (s * 2 * k) / 9), t[i % 3]))],
  (s, t) => [area(box(0, 0, s, s), t[0]), area(star(s / 2, s / 2, s * 0.47, 0.5, 8), t[1]), area(star(s / 2, s / 2, s * 0.29, 0.5, 8, 22.5), t[2]), area(oval(s / 2, s / 2, s * 0.08), "light")],
  (s, t) => [area(box(0, 0, s, s), t[0]), ...[0, 1, 2, 3].flatMap((i) => put([area(petal(0, 0, s * 0.64, s * 0.34, 45, 0.5, 0.1), t[1]), stroke(open([[s * 0.1, s * 0.1], [s * 0.36, s * 0.36]]), 0.7)], s / 2, s / 2, 1, i * 90)), ...[0, 1, 2, 3].flatMap((i) => put([area(petal(0, 0, s * 0.42, s * 0.2, 0, 0.6, 0.8), t[2])], s / 2, s / 2, 1, i * 90)), area(oval(s / 2, s / 2, s * 0.09), "center")],
  (s, t) => [area(box(0, 0, s, s), "light"), ...[0, 1, 2, 3].flatMap((i) => put([1, 0.76, 0.52, 0.28].map((k, j) => area(arc(-s / 2, -s / 2, (s / 2) * k, (s / 2) * k, 0, 90).concat([{ op: "L", p: [-s / 2, -s / 2] }, { op: "Z", p: [] }]), t[j % 3])), s / 2, s / 2, 1, i * 90)), area(poly([[s / 2, s * 0.36], [s * 0.64, s / 2], [s / 2, s * 0.64], [s * 0.36, s / 2]]), t[1])],
  (s, t) => [area(box(0, 0, s, s), t[0]), ...Array.from({ length: 8 }, (_, i) => area(poly([[s / 2, s / 2], [s / 2 + s * 0.47 * Math.cos(rad(i * 45)), s / 2 + s * 0.47 * Math.sin(rad(i * 45))], [s / 2 + s * 0.4 * Math.cos(rad(i * 45 + 45)), s / 2 + s * 0.4 * Math.sin(rad(i * 45 + 45))]]), t[i % 2 ? 1 : 2])), area(oval(s / 2, s / 2, s * 0.13), "light"), area(oval(s / 2, s / 2, s * 0.06), "center")],
  (s, t) => [area(box(0, 0, s, s), "light"), ...[0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => ((r + c) % 2 ? area(oval((c + 0.5) * (s / 3), (r + 0.5) * (s / 3), s * 0.13), t[1]) : area(box((c * s) / 3, (r * s) / 3, s / 3, s / 3), t[0])))), ...[0, 2].flatMap((r) => [0, 2].map((c) => area(heart((c + 0.5) * (s / 3), (r + 0.5) * (s / 3), s * 0.1), t[2]))), area(softStar(s / 2, s / 2, s * 0.13), t[2])],
  (s, t) => [area(box(0, 0, s, s), t[0]), area(heart(s / 2, s * 0.52, s * 0.42), t[1]), area(heart(s / 2, s * 0.51, s * 0.29), "light"), area(heart(s / 2, s * 0.5, s * 0.15), t[2]), ...[[0.12, 0.12], [0.88, 0.12], [0.12, 0.88], [0.88, 0.88]].map(([x, y]) => area(oval(x * s, y * s, s * 0.055), t[2], 0.8))],
];

export function quiltPage(rng: Rng, w: number, h: number, detail: number): Art {
  const cols = detail > 0.7 ? 4 : 3;
  const s = w / cols;
  const rows = Math.max(1, Math.round(h / s));
  const H = rows * s;
  const order = pick(rng, TILES, cols * rows);
  const shapes: Shape[] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) shapes.push(...put(order[r * cols + c](s, shuffle(rng, FILLS).slice(0, 3)), c * s, r * s));
  return { w, h, shapes: put([...shapes, stroke(box(0, 0, w, H), 1.3)], 0, (h - H) / 2 > 0 ? (h - H) / 2 : 0, 1, 0, H > h ? h / H : 1) };
}

const REPEATS: Array<(rng: Rng, w: number, h: number, u: number) => Shape[]> = [
  // Overlapping fish scales, each with nested arcs.
  (rng, w, h, u) => {
    const out: Shape[] = [];
    const t = shuffle(rng, FILLS);
    const deco = randInt(rng, 0, 2);
    for (let r = Math.ceil(h / (u * 0.5)) + 1; r >= -1; r--)
      for (let c = -1; c <= Math.ceil(w / u) + 1; c++) {
        const x = c * u + (r % 2 ? u / 2 : 0);
        const y = h - r * u * 0.5 + u * 0.5;
        out.push(area(oval(x, y, u / 2), t[Math.abs(r) % 3]), area(oval(x, y, u * 0.36), "light", 0.85), area(oval(x, y, u * 0.22), t[(Math.abs(r) + 1) % 3], 0.85));
        if (deco) out.push(...(deco === 1 ? [area(oval(x, y - u * 0.29, u * 0.035), "sun", 0.6)] : [-30, 0, 30].map((a) => stroke(open([[x + u * 0.23 * Math.sin(rad(a)), y - u * 0.23 * Math.cos(rad(a))], [x + u * 0.35 * Math.sin(rad(a)), y - u * 0.35 * Math.cos(rad(a))]]), 0.7))));
      }
    return out;
  },
  // Interlocking circles that make four-petal flowers.
  (rng, w, h, u) => {
    const t = shuffle(rng, FILLS);
    const out: Shape[] = [area(box(-u, -u, w + 2 * u, h + 2 * u), "light")];
    for (let r = -1; r <= Math.ceil(h / u) + 1; r++)
      for (let c = -1; c <= Math.ceil(w / u) + 1; c++) {
        const x = c * u;
        const y = r * u;
        for (const a of [0, 90]) out.push(area(petal(x, y, u, u * 0.36, a, 0.5, 0), t[(r + c + 4) % 2]), area(petal(x + (a ? 0 : u * 0.2), y + (a ? u * 0.2 : 0), u * 0.6, u * 0.18, a, 0.5, 0), "light", 0.75));
        out.push(area(softStar(x + u / 2, y + u / 2, u * 0.17), t[2], 0.9), area(oval(x, y, u * 0.09), t[3], 0.9));
      }
    return out;
  },
  // Ogee lattice with a flower in each cell.
  (rng, w, h, u) => {
    const t = shuffle(rng, FILLS);
    const f = pick(rng, FLOWER_NAMES, 2);
    const out: Shape[] = [];
    const H = u * 1.35;
    for (let r = -1; r <= Math.ceil(h / (H / 2)) + 1; r++)
      for (let c = -1; c <= Math.ceil(w / u) + 1; c++) {
        const x = c * u + (r % 2 ? u / 2 : 0);
        const y = (r * H) / 2;
        const cell = (k: number) => `M${x} ${y - (H / 2) * k}C${x + u * 0.06 * k} ${y - H * 0.28 * k} ${x + (u / 2) * k} ${y - H * 0.24 * k} ${x + (u / 2) * k} ${y}C${x + (u / 2) * k} ${y + H * 0.24 * k} ${x + u * 0.06 * k} ${y + H * 0.28 * k} ${x} ${y + (H / 2) * k}C${x - u * 0.06 * k} ${y + H * 0.28 * k} ${x - (u / 2) * k} ${y + H * 0.24 * k} ${x - (u / 2) * k} ${y}C${x - (u / 2) * k} ${y - H * 0.24 * k} ${x - u * 0.06 * k} ${y - H * 0.28 * k} ${x} ${y - (H / 2) * k}Z`;
        out.push(area(cell(1), t[Math.abs(r) % 2]), area(cell(0.8), "light", 0.85), ...flower(f[Math.abs(r) % 2], x, y, u * 0.27, 0, 22));
      }
    return out;
  },
  // Rows of waves, dots and leaves.
  (rng, w, h, u) => {
    const out: Shape[] = [];
    const t = shuffle(rng, FILLS);
    let y = -u * 0.2;
    let k = randInt(rng, 0, 4);
    while (y < h + u * 0.3) {
      const rh = u * (0.42 + 0.22 * ((k * 7) % 3));
      out.push(area([...wave(-u, w + u, y, u * 0.5, u * 0.08), { op: "L", p: [w + u, h + u] }, { op: "L", p: [-u, h + u] }, { op: "Z", p: [] }], t[k % t.length]));
      const n = Math.ceil(w / (u * 0.5)) + 2;
      for (let i = -1; i < n; i++) {
        const x = i * u * 0.5 + u * 0.25;
        const cy = y + rh * 0.56;
        const r = rh * 0.27;
        if (k % 5 === 0) out.push(area(oval(x, cy, r), "light"), area(oval(x, cy, r * 0.45), "sun", 0.8));
        else if (k % 5 === 1) out.push(area(petal(x, cy + r, r * 2.2, r * 1.2, -90, 0.5, 0.1), "leaf"), stroke(open([[x, cy + r * 0.7], [x, cy - r * 0.6]]), 0.6));
        else if (k % 5 === 2) out.push(area(heart(x, cy, r * 0.95), "light"));
        else if (k % 5 === 3) out.push(area(softStar(x, cy, r * 1.1), "sun"));
        else out.push(area(poly([[x, cy - r * 1.1], [x + r * 0.9, cy], [x, cy + r * 1.1], [x - r * 0.9, cy]]), "light"), area(oval(x, cy, r * 0.32), "accent", 0.8));
      }
      y += rh * 1.12 + u * 0.06;
      k++;
    }
    return out;
  },
  // Honeycomb of little flowers and rings.
  (rng, w, h, u) => {
    const t = shuffle(rng, FILLS);
    const f = pick(rng, FLOWER_NAMES, 3);
    const out: Shape[] = [];
    const R = u * 0.58;
    const hex = (x: number, y: number, r: number) => poly(Array.from({ length: 6 }, (_, i): Pt => [x + r * Math.cos(rad(60 * i - 30)), y + r * Math.sin(rad(60 * i - 30))]));
    for (let r = -1; r <= Math.ceil(h / (R * 1.5)) + 1; r++)
      for (let c = -1; c <= Math.ceil(w / (R * 1.732)) + 1; c++) {
        const x = (c + (r % 2 ? 0.5 : 0)) * R * 1.732;
        const y = r * R * 1.5;
        const k = Math.abs(r * 2 + c * 3 + (r % 2 ? 1 : 0)) % 4;
        out.push(area(hex(x, y, R), t[k]), area(hex(x, y, R * 0.82), "light", 0.85));
        if (k < 3) out.push(...flower(f[k], x, y, R * 0.62, 30 * k, 22));
        else out.push(area(hex(x, y, R * 0.56), t[1], 0.85), area(softStar(x, y, R * 0.34), "sun", 0.85));
      }
    return out;
  },
  // Paisley-like drops in rows.
  (rng, w, h, u) => {
    const t = shuffle(rng, FILLS);
    const out: Shape[] = [area(box(-u, -u, w + 2 * u, h + 2 * u), "light")];
    const drop = (tone: Tone): Shape[] => [
      area("M2 -50C26 -50 38 -24 34 4C30 32 6 44 -14 38C-36 32 -42 6 -26 -10C-10 -26 8 -30 2 -50Z", tone),
      area("M4 -26C16 -18 22 -4 18 10C14 24 0 28 -11 24C-24 18 -26 4 -15 -4C-4 -12 6 -14 4 -26Z", "light", 0.85),
      ...flower(FLOWER_NAMES[0], -1, 9, 12, 0, 99),
      ...[-60, -24, 12, 48].map((a) => area(oval(4 + 25 * Math.cos(rad(a)), 0 + 27 * Math.sin(rad(a)), 2.6), "sun", 0.6)),
    ];
    for (let r = -1; r <= Math.ceil(h / (u * 0.82)) + 1; r++)
      for (let c = -1; c <= Math.ceil(w / (u * 0.86)) + 1; c++) {
        const x = c * u * 0.86 + (r % 2 ? u * 0.43 : 0);
        out.push(...put(drop(t[Math.abs(r) % 3]), x, r * u * 0.82, (r % 2 ? -1 : 1) * (u / 112), 0), area(oval(x + u * 0.43, r * u * 0.82 - u * 0.3, u * 0.055), t[3], 0.8));
      }
    return out;
  },
];

export function patternPage(rng: Rng, w: number, h: number, detail: number): Art {
  const u = Math.min(w, h) / (3.1 + detail * 2);
  const shapes = REPEATS[randInt(rng, 0, REPEATS.length - 1)](rng, w, h, u);
  return { w, h, shapes: [...clip(shapes, frame(w, h)), edge(w, h)] };
}
export const PATTERN_COUNT = REPEATS.length;
export function patternNo(i: number, rng: Rng, w: number, h: number, detail: number): Art {
  const u = Math.min(w, h) / (3.1 + detail * 2);
  return { w, h, shapes: [...clip(REPEATS[i % REPEATS.length](rng, w, h, u), frame(w, h)), edge(w, h)] };
}

/** Round medallion cut-out of a pattern, for the middle of a wreath. */
export function medallion(rng: Rng, R: number, detail: number): Shape[] {
  const p = REPEATS[randInt(rng, 0, REPEATS.length - 1)](rng, R * 2, R * 2, (R * 2) / (3 + detail));
  return [...clip(put(p, -R, -R), ovalClip(0, 0, R, R)), stroke(oval(0, 0, R), 1.2)];
}
