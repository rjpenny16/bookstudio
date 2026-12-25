import { boundsOf, clipClosed, clipOpen, flatten, geo, overlaps, place, polyGeo, type Bounds, type Geo, type Pt } from "./path";

/**
 * The vocabulary drawings are made of. A shape is an outline with a paper,
 * ink or empty fill; paper fills hide whatever is behind them, so a drawing
 * is simply a list of shapes from back to front and comes out as clean line
 * art. Each shape also names its tone (petal, leaf, fur...), so the same
 * drawing can be colored in for the cover.
 */

export type Tone =
  | "main"
  | "light"
  | "accent"
  | "accent2"
  | "dark"
  | "petal"
  | "petal2"
  | "center"
  | "leaf"
  | "stem"
  | "sky"
  | "ground"
  | "water"
  | "wood"
  | "sun"
  | "white"
  | "blush"
  | "metal"
  | "glass";

export interface Shape {
  g: Geo;
  /** Paper hides what's behind it; ink is solid black; none is only a line. */
  fill: "paper" | "ink" | "none";
  /** Line weight relative to the page's (0 = no line). */
  w: number;
  tone: Tone;
  /** An exact color, over the tone's (a pig is pink whatever the palette). */
  color?: string;
}

/** A drawing: shapes from back to front in a `w` x `h` space. */
export interface Art {
  w: number;
  h: number;
  shapes: Shape[];
}

type G = Geo | string;
const G = (g: G): Geo => (typeof g === "string" ? geo(g) : g);

/** A closed area to color. */
export const area = (g: G, tone: Tone = "main", w = 1): Shape => ({ g: G(g), fill: "paper", w, tone });
/** A line on top of what's behind it. */
export const stroke = (g: G, w = 0.8, tone: Tone = "dark"): Shape => ({ g: G(g), fill: "none", w, tone });
/** Solid black (eyes, noses). */
export const ink = (g: G): Shape => ({ g: G(g), fill: "ink", w: 0, tone: "dark" });
/** Paper with no outline: a highlight, or a patch that hides a seam. */
export const blank = (g: G, tone: Tone = "white"): Shape => ({ g: G(g), fill: "paper", w: 0, tone });

/** Move a group of shapes: scaled, rotated (degrees) about the group's origin, then shifted. Negative `s` mirrors. */
export function put(shapes: Shape[], x: number, y: number, s = 1, rot = 0, sy = Math.abs(s)): Shape[] {
  return shapes.map((k) => ({ ...k, g: place(k.g, x, y, s, sy, rot) }));
}

/* ------------------------------- geometry --------------------------------- */

const K = 0.5523;

export function oval(cx: number, cy: number, rx: number, ry = rx, rot = 0): Geo {
  const kx = rx * K;
  const ky = ry * K;
  const g: Geo = [
    { op: "M", p: [-rx, 0] },
    { op: "C", p: [-rx, -ky, -kx, -ry, 0, -ry] },
    { op: "C", p: [kx, -ry, rx, -ky, rx, 0] },
    { op: "C", p: [rx, ky, kx, ry, 0, ry] },
    { op: "C", p: [-kx, ry, -rx, ky, -rx, 0] },
    { op: "Z", p: [] },
  ];
  return place(g, cx, cy, 1, 1, rot);
}

/** A soft rounded box ("squircle") that reads friendlier than an ellipse. `sq` from 0 (ellipse) to 1 (box). */
export function blob(cx: number, cy: number, rx: number, ry: number, sq = 0.35, rot = 0): Geo {
  const k = K + (1 - K) * sq;
  const g: Geo = [
    { op: "M", p: [-rx, 0] },
    { op: "C", p: [-rx, -ry * k, -rx * k, -ry, 0, -ry] },
    { op: "C", p: [rx * k, -ry, rx, -ry * k, rx, 0] },
    { op: "C", p: [rx, ry * k, rx * k, ry, 0, ry] },
    { op: "C", p: [-rx * k, ry, -rx, ry * k, -rx, 0] },
    { op: "Z", p: [] },
  ];
  return place(g, cx, cy, 1, 1, rot);
}

/** Rounded rectangle from its top-left corner. */
export function box(x: number, y: number, w: number, h: number, r = 0): Geo {
  const q = Math.min(r, w / 2, h / 2);
  if (q <= 0) return geo(`M${x} ${y}H${x + w}V${y + h}H${x}Z`);
  const k = q * (1 - K);
  return [
    { op: "M", p: [x + q, y] },
    { op: "L", p: [x + w - q, y] },
    { op: "C", p: [x + w - k, y, x + w, y + k, x + w, y + q] },
    { op: "L", p: [x + w, y + h - q] },
    { op: "C", p: [x + w, y + h - k, x + w - k, y + h, x + w - q, y + h] },
    { op: "L", p: [x + q, y + h] },
    { op: "C", p: [x + k, y + h, x, y + h - k, x, y + h - q] },
    { op: "L", p: [x, y + q] },
    { op: "C", p: [x, y + k, x + k, y, x + q, y] },
    { op: "Z", p: [] },
  ];
}

export function poly(points: Pt[]): Geo {
  return polyGeo(points, true);
}

export function open(points: Pt[]): Geo {
  return polyGeo(points, false);
}

/** Part of a circle from angle a0 to a1 (degrees, clockwise from 3 o'clock) as an open curve. */
export function arc(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number): Geo {
  const n = Math.max(1, Math.ceil(Math.abs(a1 - a0) / 60));
  const d = (((a1 - a0) / n) * Math.PI) / 180;
  const k = (4 / 3) * Math.tan(d / 4);
  let a = (a0 * Math.PI) / 180;
  const g: Geo = [{ op: "M", p: [cx + rx * Math.cos(a), cy + ry * Math.sin(a)] }];
  for (let i = 0; i < n; i++) {
    const b = a + d;
    g.push({
      op: "C",
      p: [cx + rx * (Math.cos(a) - k * Math.sin(a)), cy + ry * (Math.sin(a) + k * Math.cos(a)), cx + rx * (Math.cos(b) + k * Math.sin(b)), cy + ry * (Math.sin(b) - k * Math.cos(b)), cx + rx * Math.cos(b), cy + ry * Math.sin(b)],
    });
    a = b;
  }
  return g;
}

/** Star with rounded-looking proportions; `rot` in degrees, 0 = one point up. */
export function star(cx: number, cy: number, r: number, inner = 0.5, points = 5, rot = 0): Geo {
  return poly(
    Array.from({ length: points * 2 }, (_, i): Pt => {
      const a = -Math.PI / 2 + (rot * Math.PI) / 180 + (i * Math.PI) / points;
      const q = i % 2 ? r * inner : r;
      return [cx + q * Math.cos(a), cy + q * Math.sin(a)];
    }),
  );
}

/** A plump star with curved points. */
export function softStar(cx: number, cy: number, r: number, rot = 0, points = 5): Geo {
  const g: Geo = [];
  const at = (i: number, q: number): Pt => {
    const a = -Math.PI / 2 + (rot * Math.PI) / 180 + (i * Math.PI) / points;
    return [cx + q * Math.cos(a), cy + q * Math.sin(a)];
  };
  // Each point is a rounded tip between two notches.
  for (let i = 0; i < points; i++) {
    const notch = at(i * 2 - 1, r * 0.56);
    const next = at(i * 2 + 1, r * 0.56);
    const l = at(i * 2 - 0.16, r * 0.97);
    const rr = at(i * 2 + 0.16, r * 0.97);
    const tip = at(i * 2, r * 1.09);
    if (!i) g.push({ op: "M", p: notch });
    g.push({ op: "L", p: l }, { op: "C", p: [l[0] + (tip[0] - l[0]) * 0.75, l[1] + (tip[1] - l[1]) * 0.75, rr[0] + (tip[0] - rr[0]) * 0.75, rr[1] + (tip[1] - rr[1]) * 0.75, ...rr] }, { op: "L", p: next });
  }
  g.push({ op: "Z", p: [] });
  return g;
}

/** Heart `r` wide on each side of its center. */
export function heart(cx: number, cy: number, r: number, rot = 0): Geo {
  return place(geo("M0 .95C-.35 .62 -1 .2 -1 -.3C-1 -.72 -.7 -.95 -.45 -.95C-.22 -.95 -.06 -.8 0 -.6C.06 -.8 .22 -.95 .45 -.95C.7 -.95 1 -.72 1 -.3C1 .2 .35 .62 0 .95Z"), cx, cy, r, r, rot);
}

/** Pointed petal or leaf from the origin of the call, `len` long and `wid` wide, pointing `a` degrees (0 = right). `at` is where it is widest. */
export function petal(x: number, y: number, len: number, wid: number, a: number, at = 0.5, round = 0): Geo {
  const h = wid / 2;
  const g: Geo = [
    { op: "M", p: [0, 0] },
    { op: "C", p: [len * at * 0.35, -h * 1.15, len * at * 1.15, -h * 1.25, len * (at + (1 - at) * 0.45), -h * (0.78 + round * 0.35)] },
    { op: "C", p: [len * (0.92 + round * 0.08), -h * (0.35 + round * 0.55), len, -h * round * 0.5, len, 0] },
    { op: "C", p: [len, h * round * 0.5, len * (0.92 + round * 0.08), h * (0.35 + round * 0.55), len * (at + (1 - at) * 0.45), h * (0.78 + round * 0.35)] },
    { op: "C", p: [len * at * 1.15, h * 1.25, len * at * 0.35, h * 1.15, 0, 0] },
    { op: "Z", p: [] },
  ];
  return place(g, x, y, 1, 1, a);
}

/** Fluffy cloud, `w` wide, sitting on y. */
export function cloud(cx: number, y: number, w: number): Geo {
  return place(geo("M-.42 0C-.56 0 -.56 -.2 -.41 -.21C-.43 -.36 -.24 -.42 -.17 -.32C-.11 -.5 .15 -.5 .19 -.31C.29 -.41 .44 -.32 .4 -.2C.55 -.2 .55 0 .42 0Z"), cx, y, w);
}

/** Bumpy outline (fur, wool, frosting): `n` round bumps around an ellipse. */
export function scallop(cx: number, cy: number, rx: number, ry: number, n: number, depth = 0.16, rot = 0): Geo {
  const g: Geo = [];
  const at = (i: number, q: number): Pt => {
    const a = ((rot + (i * 360) / n) * Math.PI) / 180;
    return [cx + rx * q * Math.cos(a), cy + ry * q * Math.sin(a)];
  };
  for (let i = 0; i < n; i++) {
    if (!i) g.push({ op: "M", p: at(0, 1) });
    g.push({ op: "C", p: [...at(i + 0.12, 1 + depth * 1.35), ...at(i + 0.88, 1 + depth * 1.35), ...at(i + 1, 1)] });
  }
  g.push({ op: "Z", p: [] });
  return g;
}

/** A wavy line from x0 to x1 at y, with bumps `len` long and `amp` high. */
export function wave(x0: number, x1: number, y: number, len: number, amp: number): Geo {
  const n = Math.max(1, Math.round((x1 - x0) / len));
  const s = (x1 - x0) / n;
  const g: Geo = [{ op: "M", p: [x0, y] }];
  for (let i = 0; i < n; i++) {
    const x = x0 + i * s;
    const d = i % 2 ? amp : -amp;
    g.push({ op: "C", p: [x + s * 0.36, y + d * 1.33, x + s * 0.64, y + d * 1.33, x + s, y] });
  }
  return g;
}

/** Close an open curve down to `y` to make filled ground or water. */
export function floor(top: Geo, y: number): Geo {
  const first = top[0].p;
  const last = top[top.length - 1].p;
  return [...top, { op: "L", p: [last[last.length - 2], y] }, { op: "L", p: [first[0], y] }, { op: "Z", p: [] }];
}

/* --------------------------------- art ------------------------------------ */

export const shapeBounds = (shapes: Shape[]): Bounds =>
  shapes.reduce<Bounds>(
    (b, s) => {
      const k = boundsOf(s.g);
      return { x0: Math.min(b.x0, k.x0), y0: Math.min(b.y0, k.y0), x1: Math.max(b.x1, k.x1), y1: Math.max(b.y1, k.y1) };
    },
    { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity },
  );

/** Scale a group to fit inside a box, centered. Returns the moved shapes. */
export function fit(shapes: Shape[], x: number, y: number, w: number, h: number): Shape[] {
  const b = shapeBounds(shapes);
  const s = Math.min(w / Math.max(1e-6, b.x1 - b.x0), h / Math.max(1e-6, b.y1 - b.y0));
  return put(shapes, x + w / 2 - ((b.x0 + b.x1) / 2) * s, y + h / 2 - ((b.y0 + b.y1) / 2) * s, s);
}

export const rectClip = (x: number, y: number, w: number, h: number): Pt[] => [
  [x, y],
  [x + w, y],
  [x + w, y + h],
  [x, y + h],
];

/** Ellipse as a convex clip polygon. */
export const ovalClip = (cx: number, cy: number, rx: number, ry: number, n = 72): Pt[] => Array.from({ length: n }, (_, i): Pt => [cx + rx * Math.cos((i * 2 * Math.PI) / n), cy + ry * Math.sin((i * 2 * Math.PI) / n)]);

const inClip = (clip: Pt[], x: number, y: number) =>
  clip.every((a, i) => {
    const b = clip[(i + 1) % clip.length];
    return (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]) >= -1e-6;
  });

/**
 * Cut shapes to a convex outline (a page frame, a round medallion). Shapes
 * fully inside keep their exact curves; ones that cross the edge are cut
 * along it, so nothing is drawn outside.
 */
export function clip(shapes: Shape[], to: Pt[], step = 1.2): Shape[] {
  const cb = { x0: Math.min(...to.map((p) => p[0])), x1: Math.max(...to.map((p) => p[0])), y0: Math.min(...to.map((p) => p[1])), y1: Math.max(...to.map((p) => p[1])) };
  const out: Shape[] = [];
  for (const s of shapes) {
    const b = boundsOf(s.g);
    if (!overlaps(b, cb)) continue;
    if (inClip(to, b.x0, b.y0) && inClip(to, b.x1, b.y0) && inClip(to, b.x1, b.y1) && inClip(to, b.x0, b.y1)) {
      out.push(s);
      continue;
    }
    const g: Geo = [];
    for (const p of flatten(s.g, step)) {
      if (p.closed && s.fill !== "none") {
        const cut = clipClosed(p.points, to);
        if (cut.length > 2) g.push(...polyGeo(cut, true));
      } else for (const run of clipOpen(p.closed ? [...p.points, p.points[0]] : p.points, to)) g.push(...polyGeo(run, false));
    }
    if (g.length) out.push({ ...s, g });
  }
  return out;
}
