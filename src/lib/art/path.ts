/**
 * Path geometry for the drawing engine. Drawings are written as SVG path
 * strings and small shape helpers, kept as absolute move/line/cubic commands
 * so they can be moved, scaled, mirrored, clipped and measured, and drawn
 * identically by the canvas, Fabric and pdf-lib.
 */

export type Pt = [number, number];
/** One command: M and L hold a point, C two controls and a point, Z nothing. */
export type Cmd = { op: "M" | "L" | "C"; p: number[] } | { op: "Z"; p: [] };
export type Geo = Cmd[];

export interface Bounds {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

const ARGS: Record<string, number> = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, Z: 0 };

/** Parse SVG path data (every command except arcs, absolute or relative). */
export function geo(d: string): Geo {
  const tokens = d.match(/[a-zA-Z]|-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g) ?? [];
  const out: Geo = [];
  let i = 0;
  let op = "";
  let x = 0;
  let y = 0;
  let sx = 0;
  let sy = 0;
  // Last control point, for S and T.
  let cx = 0;
  let cy = 0;
  let prev = "";
  while (i < tokens.length) {
    if (/[a-zA-Z]/.test(tokens[i])) op = tokens[i++];
    const up = op.toUpperCase();
    const n = ARGS[up];
    if (n === undefined) throw new Error(`Unsupported path command "${op}"`);
    const rel = op !== up;
    const a = tokens.slice(i, i + n).map(Number);
    if (a.length < n) throw new Error(`Path data ends inside "${op}"`);
    i += n;
    const X = (v: number) => (rel ? x + v : v);
    const Y = (v: number) => (rel ? y + v : v);
    switch (up) {
      case "M":
        [x, y] = [X(a[0]), Y(a[1])];
        [sx, sy] = [x, y];
        out.push({ op: "M", p: [x, y] });
        // Further pairs after a move are lines.
        op = rel ? "l" : "L";
        break;
      case "L":
        [x, y] = [X(a[0]), Y(a[1])];
        out.push({ op: "L", p: [x, y] });
        break;
      case "H":
        x = X(a[0]);
        out.push({ op: "L", p: [x, y] });
        break;
      case "V":
        y = Y(a[0]);
        out.push({ op: "L", p: [x, y] });
        break;
      case "C":
      case "S": {
        const smooth = up === "S";
        const c1: Pt = smooth ? (/[CS]/.test(prev) ? [2 * x - cx, 2 * y - cy] : [x, y]) : [X(a[0]), Y(a[1])];
        const k = smooth ? 0 : 2;
        const c2: Pt = [X(a[k]), Y(a[k + 1])];
        const end: Pt = [X(a[k + 2]), Y(a[k + 3])];
        out.push({ op: "C", p: [...c1, ...c2, ...end] });
        [cx, cy] = c2;
        [x, y] = end;
        break;
      }
      case "Q":
      case "T": {
        const smooth = up === "T";
        const q: Pt = smooth ? (/[QT]/.test(prev) ? [2 * x - cx, 2 * y - cy] : [x, y]) : [X(a[0]), Y(a[1])];
        const k = smooth ? 0 : 2;
        const end: Pt = [X(a[k]), Y(a[k + 1])];
        out.push({ op: "C", p: [x + ((q[0] - x) * 2) / 3, y + ((q[1] - y) * 2) / 3, end[0] + ((q[0] - end[0]) * 2) / 3, end[1] + ((q[1] - end[1]) * 2) / 3, ...end] });
        [cx, cy] = q;
        [x, y] = end;
        break;
      }
      default:
        out.push({ op: "Z", p: [] });
        [x, y] = [sx, sy];
    }
    prev = up;
  }
  return out;
}

/** Map every point (affine maps keep curves exact). */
export function mapGeo(g: Geo, f: (x: number, y: number) => Pt): Geo {
  return g.map((c) => {
    if (c.op === "Z") return c;
    const p: number[] = [];
    for (let i = 0; i < c.p.length; i += 2) p.push(...f(c.p[i], c.p[i + 1]));
    return { op: c.op, p };
  });
}

/** Move to (dx, dy) after scaling and rotating (degrees) about the origin. A negative `sx` mirrors. */
export function place(g: Geo, dx: number, dy: number, sx = 1, sy = Math.abs(sx), rot = 0): Geo {
  const a = (rot * Math.PI) / 180;
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  return mapGeo(g, (x, y) => [dx + x * sx * cos - y * sy * sin, dy + x * sx * sin + y * sy * cos]);
}

const num = (v: number) => {
  const r = Math.round(v * 100) / 100;
  return (Object.is(r, -0) ? 0 : r).toString();
};

/** SVG path data, to a hundredth of a unit. */
export function toD(g: Geo): string {
  return g.map((c) => (c.op === "Z" ? "Z" : `${c.op}${c.p.map(num).join(" ")}`)).join("");
}

/** Box around the points and controls (always contains the curve). */
export function boundsOf(g: Geo): Bounds {
  const b: Bounds = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
  for (const c of g)
    for (let i = 0; i < c.p.length; i += 2) {
      b.x0 = Math.min(b.x0, c.p[i]);
      b.x1 = Math.max(b.x1, c.p[i]);
      b.y0 = Math.min(b.y0, c.p[i + 1]);
      b.y1 = Math.max(b.y1, c.p[i + 1]);
    }
  return b;
}

export const overlaps = (a: Bounds, b: Bounds, pad = 0) => a.x0 - pad < b.x1 && a.x1 + pad > b.x0 && a.y0 - pad < b.y1 && a.y1 + pad > b.y0;

export interface Poly {
  points: Pt[];
  closed: boolean;
}

/** Straight-line version of a path, one polyline per subpath, with curves split into steps about `step` units long. */
export function flatten(g: Geo, step = 2): Poly[] {
  const out: Poly[] = [];
  let cur: Poly | null = null;
  let x = 0;
  let y = 0;
  for (const c of g) {
    if (c.op === "M") {
      cur = { points: [[c.p[0], c.p[1]]], closed: false };
      out.push(cur);
    } else if (c.op === "Z") {
      if (cur) cur.closed = true;
      cur = null;
      continue;
    } else {
      if (!cur) {
        cur = { points: [[x, y]], closed: false };
        out.push(cur);
      }
      if (c.op === "L") cur.points.push([c.p[0], c.p[1]]);
      else {
        const [x1, y1, x2, y2, x3, y3] = c.p;
        const len = Math.hypot(x1 - x, y1 - y) + Math.hypot(x2 - x1, y2 - y1) + Math.hypot(x3 - x2, y3 - y2);
        const n = Math.max(2, Math.min(80, Math.ceil(len / step)));
        for (let k = 1; k <= n; k++) {
          const t = k / n;
          const u = 1 - t;
          cur.points.push([u * u * u * x + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3, u * u * u * y + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3]);
        }
      }
    }
    x = c.p[c.p.length - 2];
    y = c.p[c.p.length - 1];
  }
  return out;
}

export function polyGeo(points: Pt[], closed: boolean): Geo {
  if (points.length < 2) return [];
  return [{ op: "M", p: [...points[0]] }, ...points.slice(1).map((p): Cmd => ({ op: "L", p: [...p] })), ...(closed ? [{ op: "Z", p: [] } as Cmd] : [])];
}

/** Which side of the edge a→b a point is on (positive: inside, for a clip polygon wound clockwise on screen). */
const side = (a: Pt, b: Pt, p: Pt) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);

const cross = (p: Pt, q: Pt, sp: number, sq: number): Pt => {
  const t = sp / (sp - sq);
  return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
};

/** Clip a filled shape to a convex polygon (Sutherland-Hodgman). */
export function clipClosed(points: Pt[], clip: Pt[]): Pt[] {
  let poly = points;
  for (let e = 0; e < clip.length && poly.length; e++) {
    const a = clip[e];
    const b = clip[(e + 1) % clip.length];
    const next: Pt[] = [];
    poly.forEach((q, i) => {
      const p = poly[(i + poly.length - 1) % poly.length];
      const sp = side(a, b, p);
      const sq = side(a, b, q);
      if (sq >= 0) {
        if (sp < 0) next.push(cross(p, q, sp, sq));
        next.push(q);
      } else if (sp >= 0) next.push(cross(p, q, sp, sq));
    });
    poly = next;
  }
  return poly;
}

/** The parts of an open line inside a convex polygon. */
export function clipOpen(points: Pt[], clip: Pt[]): Pt[][] {
  const out: Pt[][] = [];
  let run: Pt[] = [];
  const same = (p: Pt, q: Pt) => Math.abs(p[0] - q[0]) < 1e-6 && Math.abs(p[1] - q[1]) < 1e-6;
  const end = () => {
    if (run.length > 1) out.push(run);
    run = [];
  };
  for (let i = 1; i < points.length; i++) {
    let t0 = 0;
    let t1 = 1;
    const p = points[i - 1];
    const q = points[i];
    for (let e = 0; e < clip.length && t0 <= t1; e++) {
      const a = clip[e];
      const b = clip[(e + 1) % clip.length];
      const sp = side(a, b, p);
      const sq = side(a, b, q);
      if (sp < 0 && sq < 0) t1 = -1;
      else if (sp < 0) t0 = Math.max(t0, sp / (sp - sq));
      else if (sq < 0) t1 = Math.min(t1, sp / (sp - sq));
    }
    if (t0 >= t1) {
      end();
      continue;
    }
    const at = (t: number): Pt => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    const start = at(t0);
    if (!run.length || !same(run[run.length - 1], start)) {
      end();
      run = [start];
    }
    run.push(at(t1));
    if (t1 < 1) end();
  }
  end();
  return out;
}

/** Is a point inside a closed polygon (even-odd)? */
export function insidePoly(points: Pt[], x: number, y: number): boolean {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [xi, yi] = points[i];
    const [xj, yj] = points[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
