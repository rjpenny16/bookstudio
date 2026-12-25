import { flatten, polyGeo, type Pt } from "./path";
import { crayonOf, type Crayon } from "./colors";
import type { Shape } from "./shapes";

/**
 * Looks at a finished drawing the way an eye does: what is on top at each
 * point, where the outside edge runs, and which closed areas are left to
 * color. Dot to dot, color by number and step-by-step drawing all come from it.
 */

export interface Raster {
  w: number;
  h: number;
  /** Pixels per unit. */
  s: number;
  /** Index of the topmost filled shape at each pixel, or -1. */
  top: Int16Array;
}

export function rasterize(shapes: Shape[], w: number, h: number, s = 1): Raster {
  const W = Math.ceil(w * s) + 2;
  const H = Math.ceil(h * s) + 2;
  const top = new Int16Array(W * H).fill(-1);
  shapes.forEach((shape, id) => {
    if (shape.fill === "none") return;
    const edges: Array<[number, number, number, number, number]> = [];
    for (const { points } of flatten(shape.g, 2 / s)) {
      points.forEach((p, i) => {
        const q = points[(i + 1) % points.length];
        const [x0, y0, x1, y1] = [p[0] * s + 1, p[1] * s + 1, q[0] * s + 1, q[1] * s + 1];
        if (y0 !== y1) edges.push(y0 < y1 ? [x0, y0, x1, y1, 1] : [x1, y1, x0, y0, -1]);
      });
    }
    if (!edges.length) return;
    const lo = Math.max(0, Math.floor(Math.min(...edges.map((e) => e[1]))));
    const hi = Math.min(H - 1, Math.ceil(Math.max(...edges.map((e) => e[3]))));
    for (let y = lo; y <= hi; y++) {
      const cy = y + 0.5;
      const hits = edges.filter((e) => e[1] <= cy && e[3] > cy).map((e): [number, number] => [e[0] + ((cy - e[1]) / (e[3] - e[1])) * (e[2] - e[0]), e[4]]);
      hits.sort((a, b) => a[0] - b[0]);
      let wind = 0;
      for (let i = 0; i < hits.length - 1; i++) {
        wind += hits[i][1];
        if (!wind) continue;
        const a = Math.max(0, Math.ceil(hits[i][0] - 0.5));
        const b = Math.min(W - 1, Math.ceil(hits[i + 1][0] - 0.5) - 1);
        for (let x = a; x <= b; x++) top[y * W + x] = id;
      }
    }
  });
  return { w: W, h: H, s, top };
}

/** Label the connected areas where `test` holds (4-connected). Returns the label of each pixel (-1 elsewhere) and each area's size. */
function label(W: number, H: number, test: (i: number) => boolean, same: (a: number, b: number) => boolean = () => true): { of: Int32Array; sizes: number[] } {
  const of = new Int32Array(W * H).fill(-1);
  const sizes: number[] = [];
  const stack: number[] = [];
  for (let start = 0; start < W * H; start++) {
    if (of[start] >= 0 || !test(start)) continue;
    const id = sizes.length;
    let n = 0;
    of[start] = id;
    stack.push(start);
    while (stack.length) {
      const i = stack.pop()!;
      n++;
      const x = i % W;
      for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) {
        if (j < 0 || j >= W * H || of[j] >= 0 || !test(j) || !same(i, j)) continue;
        of[j] = id;
        stack.push(j);
      }
    }
    sizes.push(n);
  }
  return { of, sizes };
}

/** Distance in pixels to the nearest pixel where `from` holds (two-pass chamfer; good to a few percent). */
function distances(W: number, H: number, from: (i: number) => boolean): Float32Array {
  const d = new Float32Array(W * H);
  for (let i = 0; i < d.length; i++) d[i] = from(i) ? 0 : 1e6;
  const D = Math.SQRT2;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (x > 0) d[i] = Math.min(d[i], d[i - 1] + 1);
      if (y > 0) d[i] = Math.min(d[i], d[i - W] + 1, x > 0 ? d[i - W - 1] + D : 1e6, x < W - 1 ? d[i - W + 1] + D : 1e6);
    }
  for (let y = H - 1; y >= 0; y--)
    for (let x = W - 1; x >= 0; x--) {
      const i = y * W + x;
      if (x < W - 1) d[i] = Math.min(d[i], d[i + 1] + 1);
      if (y < H - 1) d[i] = Math.min(d[i], d[i + W] + 1, x < W - 1 ? d[i + W + 1] + D : 1e6, x > 0 ? d[i + W - 1] + D : 1e6);
    }
  return d;
}

/* --------------------------------- outline -------------------------------- */

/** The outside edge of the drawing's biggest piece, clockwise, in drawing units. */
export function outline(r: Raster): Pt[] {
  const { w: W, h: H, s, top } = r;
  const { of, sizes } = label(W, H, (i) => top[i] >= 0);
  const big = sizes.indexOf(Math.max(...sizes));
  const on = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && of[y * W + x] === big;
  let start = -1;
  for (let i = 0; i < W * H && start < 0; i++) if (of[i] === big) start = i;
  if (start < 0) return [];
  // Moore neighbour tracing, clockwise from the topmost pixel.
  const dirs = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
  const sx = start % W;
  const sy = Math.floor(start / W);
  const pts: Pt[] = [];
  let [x, y, dir] = [sx, sy, 0];
  for (let n = 0; n < W * H; n++) {
    pts.push([x, y]);
    let k = (dir + 6) % 8;
    let step = 0;
    while (step < 8 && !on(x + dirs[k][0], y + dirs[k][1])) {
      k = (k + 1) % 8;
      step++;
    }
    if (step === 8) break;
    x += dirs[k][0];
    y += dirs[k][1];
    dir = k;
    if (x === sx && y === sy) break;
  }
  return pts.map(([px, py]): Pt => [(px - 0.5) / s, (py - 0.5) / s]);
}

const gap = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/**
 * Pick about `n` points around a closed outline: corners first (so the shape
 * reads once the dots are joined), then the longest stretches in between.
 * No two are closer than `min`.
 */
export function pickDots(line: Pt[], n: number, min: number): Pt[] {
  const N = line.length;
  if (N < 8) return [];
  const at: number[] = [0, Math.floor(N / 2)];
  const far = (i: number) => at.every((k) => gap(line[k], line[i]) >= min);
  // Where does the outline bow furthest from the straight line between two picked points?
  const bow = (a: number, b: number): [number, number] => {
    const p = line[a];
    const q = line[b % N];
    const len = gap(p, q);
    let best = -1;
    let d = 0;
    for (let k = a + 1; k < b; k += 2) {
      const c = line[k % N];
      const e = len < 1e-6 ? gap(p, c) : Math.abs((q[0] - p[0]) * (p[1] - c[1]) - (p[0] - c[0]) * (q[1] - p[1])) / len;
      if (e > d && far(k % N)) [d, best] = [e, k % N];
    }
    return [best, d];
  };
  const spans = () => at.map((a, i): [number, number] => [a, i + 1 < at.length ? at[i + 1] : at[0] + N]);
  const add = (i: number) => {
    at.push(i);
    at.sort((a, b) => a - b);
  };
  while (at.length < n) {
    let best = -1;
    let d = min * 0.12;
    for (const [a, b] of spans()) {
      const [i, e] = bow(a, b);
      if (i >= 0 && e > d) [best, d] = [i, e];
    }
    if (best < 0) break;
    add(best);
  }
  // Then halve the longest gaps, so counting on never means a leap across the page.
  while (at.length < n) {
    const [a, b] = spans().reduce((m, k) => (k[1] - k[0] > m[1] - m[0] ? k : m));
    const mid = Math.round((a + b) / 2) % N;
    if (b - a < 4 || !far(mid)) break;
    add(mid);
  }
  return at.map((i) => line[i]);
}

/* ---------------------------------- lines --------------------------------- */

/**
 * The parts of each shape's line that can be seen in the finished drawing.
 * `keep` can drop more (points too near the outline, for dot to dot). Shapes
 * seen whole come back untouched; cut ones come back as plain lines.
 */
export function visible(shapes: Shape[], r: Raster, keep: (x: number, y: number) => boolean = () => true): Shape[][] {
  const seen = (i: number, x: number, y: number) => {
    const px = Math.round(x * r.s + 0.5);
    const py = Math.round(y * r.s + 0.5);
    return px < 0 || py < 0 || px >= r.w || py >= r.h || r.top[py * r.w + px] <= i;
  };
  return shapes.map((shape, i) => {
    // Points all along straight edges too, or an edge with one hidden corner would vanish whole.
    const polys = flatten(shape.g, 1.5 / r.s).map((p) => ({ points: [...dense(p.closed ? [...p.points, p.points[0]] : p.points, 1.5 / r.s), ...(p.closed ? p.points.slice(0, 1) : p.points.slice(-1))] }));
    const ok = polys.map((p) => p.points.map(([x, y]) => seen(i, x, y) && keep(x, y)));
    if (ok.every((run) => run.every(Boolean))) return [shape];
    if (shape.fill === "ink" || shape.w === 0) return [];
    const out: Shape[] = [];
    polys.forEach((p, k) => {
      const pts = p.points;
      let run: Pt[] = [];
      const end = () => {
        const len = run.slice(1).reduce((n, q, j) => n + gap(q, run[j]), 0);
        if (len > 5) out.push({ ...shape, g: polyGeo(straighten(run), false), fill: "none" });
        run = [];
      };
      pts.forEach((q, j) => {
        if (ok[k][j]) run.push(q);
        else end();
      });
      end();
    });
    return out;
  });
}

/** The same line without the points that only sit along a straight stretch. */
function straighten(line: Pt[]): Pt[] {
  return line.filter((p, i) => {
    const [a, b] = [line[i - 1], line[i + 1]];
    return !a || !b || Math.abs((p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0])) > 1e-6 * (1 + gap(a, b));
  });
}

/** How far each point is from the outline, in drawing units. */
export function fromOutline(r: Raster, line: Pt[]): (x: number, y: number) => number {
  const mark = new Uint8Array(r.w * r.h);
  for (const [x, y] of line) mark[Math.round(y * r.s + 0.5) * r.w + Math.round(x * r.s + 0.5)] = 1;
  const d = distances(r.w, r.h, (i) => mark[i] === 1);
  return (x, y) => {
    const px = Math.max(0, Math.min(r.w - 1, Math.round(x * r.s + 0.5)));
    const py = Math.max(0, Math.min(r.h - 1, Math.round(y * r.s + 0.5)));
    return d[py * r.w + px] / r.s;
  };
}

/* --------------------------------- regions -------------------------------- */

/** The same line with points at most `step` apart, so a wall drawn along it has no gaps. */
function dense(points: Pt[], step: number): Pt[] {
  return points.flatMap((p, i): Pt[] => {
    const q = points[i + 1];
    if (!q) return [p];
    const n = Math.max(1, Math.ceil(gap(p, q) / step));
    return Array.from({ length: n }, (_, k): Pt => [p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n]);
  });
}

export interface Region {
  /** Where a number fits best, and the radius of clear space around it. */
  x: number;
  y: number;
  r: number;
  crayon: Crayon;
}

/** The separate areas to color, each with the crayon it takes. `weight` is the line weight in drawing units. */
export function regions(shapes: Shape[], r: Raster, weight: number): Region[] {
  const { w: W, h: H, s, top } = r;
  const wall = new Uint8Array(W * H);
  visible(shapes, r).forEach((parts) => {
    for (const p of parts) {
      if (!p.w) continue;
      const rad = Math.max(0.6, (p.w * weight * s) / 2);
      for (const { points, closed } of flatten(p.g, 0.7 / s))
        for (const [x, y] of dense(closed ? [...points, points[0]] : points, 0.6 / s)) {
          const cx = x * s + 0.5;
          const cy = y * s + 0.5;
          for (let py = Math.floor(cy - rad); py <= Math.ceil(cy + rad); py++)
            for (let px = Math.floor(cx - rad); px <= Math.ceil(cx + rad); px++) if (px >= 0 && py >= 0 && px < W && py < H && (px - cx) ** 2 + (py - cy) ** 2 <= rad * rad + 0.3) wall[py * W + px] = 1;
        }
    }
  });
  const inks = shapes.map((k) => k.fill === "ink");
  const names = shapes.map(crayonOf);
  const open = (i: number) => !wall[i] && top[i] >= 0 && !inks[top[i]];
  const { of, sizes } = label(W, H, open, (a, b) => names[top[a]] === names[top[b]]);
  // Clear space ends at a line, at the edge of the picture and wherever the color changes.
  const d = distances(W, H, (i) => !open(i) || i < W || i >= W * (H - 1) || i % W === 0 || i % W === W - 1 || of[i] !== of[i + 1] || of[i] !== of[i + W]);
  const best: Array<{ i: number; d: number }> = sizes.map(() => ({ i: -1, d: 0 }));
  for (let i = 0; i < W * H; i++) if (of[i] >= 0 && d[i] > best[of[i]].d) best[of[i]] = { i, d: d[i] };
  return best.filter((b) => b.i >= 0).map((b) => ({ x: ((b.i % W) - 0.5) / s, y: (Math.floor(b.i / W) - 0.5) / s, r: b.d / s, crayon: names[top[b.i]] }));
}
