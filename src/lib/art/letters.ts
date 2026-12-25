import { flatten, geo, place, toD, type Geo, type Pt } from "./path";

/**
 * Letterforms as pen strokes, in the order and direction children are taught
 * to write them. Capitals run from y 0 to the baseline at 100, small letters
 * from the midline at 50; tails go down to 150. Used for tracing sheets and,
 * drawn fat with a hollow middle, for words to color.
 */

interface Glyph {
  w: number;
  strokes: string[];
}

const bowl = "M46 60C40 53 33 50 25 50C10 50 0 60 0 75C0 90 10 100 25 100C34 100 42 96 46 88";
const G: Record<string, Glyph> = {
  A: { w: 72, strokes: ["M36 0L0 100", "M36 0L72 100", "M14 62H58"] },
  B: { w: 58, strokes: ["M0 0V100", "M0 0H26C60 0 60 48 26 48H0", "M26 48C68 48 68 100 26 100H0"] },
  C: { w: 68, strokes: ["M68 22C58 6 47 0 37 0C12 0 0 24 0 50C0 76 12 100 37 100C47 100 58 94 68 78"] },
  D: { w: 68, strokes: ["M0 0V100", "M0 0H22C84 0 84 100 22 100H0"] },
  E: { w: 52, strokes: ["M0 0V100", "M0 0H52", "M0 48H42", "M0 100H52"] },
  F: { w: 52, strokes: ["M0 0V100", "M0 0H52", "M0 48H42"] },
  G: { w: 70, strokes: ["M68 22C58 6 47 0 37 0C12 0 0 24 0 50C0 76 12 100 37 100C58 100 70 86 70 56H42"] },
  H: { w: 62, strokes: ["M0 0V100", "M62 0V100", "M0 48H62"] },
  I: { w: 40, strokes: ["M20 0V100", "M0 0H40", "M0 100H40"] },
  J: { w: 46, strokes: ["M46 0V68C46 110 0 110 0 72"] },
  K: { w: 60, strokes: ["M0 0V100", "M56 0L0 58", "M20 40L60 100"] },
  L: { w: 50, strokes: ["M0 0V100H50"] },
  M: { w: 80, strokes: ["M0 0V100", "M0 0L40 68L80 0", "M80 0V100"] },
  N: { w: 62, strokes: ["M0 0V100", "M0 0L62 100", "M62 0V100"] },
  O: { w: 80, strokes: ["M40 0C14 0 0 24 0 50C0 76 14 100 40 100C66 100 80 76 80 50C80 24 66 0 40 0Z"] },
  P: { w: 56, strokes: ["M0 0V100", "M0 0H26C66 0 66 54 26 54H0"] },
  Q: { w: 82, strokes: ["M40 0C14 0 0 24 0 50C0 76 14 100 40 100C66 100 80 76 80 50C80 24 66 0 40 0Z", "M50 70L82 104"] },
  R: { w: 60, strokes: ["M0 0V100", "M0 0H26C66 0 66 54 26 54H0", "M26 54L60 100"] },
  S: { w: 58, strokes: ["M55 17C48 5 38 0 29 0C12 0 2 10 2 24C2 56 58 42 58 74C58 90 46 100 29 100C16 100 6 94 0 82"] },
  T: { w: 64, strokes: ["M32 0V100", "M0 0H64"] },
  U: { w: 62, strokes: ["M0 0V62C0 112 62 112 62 62V0"] },
  V: { w: 68, strokes: ["M0 0L34 100L68 0"] },
  W: { w: 94, strokes: ["M0 0L24 100L47 20L70 100L94 0"] },
  X: { w: 62, strokes: ["M0 0L62 100", "M62 0L0 100"] },
  Y: { w: 64, strokes: ["M0 0L32 48", "M64 0L32 48V100"] },
  Z: { w: 58, strokes: ["M0 0H58L0 100H58"] },
  a: { w: 46, strokes: [bowl, "M46 50V100"] },
  b: { w: 48, strokes: ["M0 0V100", "M0 62C6 54 14 50 23 50C38 50 48 60 48 75C48 90 38 100 23 100C14 100 6 96 0 88"] },
  c: { w: 44, strokes: ["M44 60C38 53 32 50 25 50C10 50 0 60 0 75C0 90 10 100 25 100C32 100 38 97 44 90"] },
  d: { w: 46, strokes: [bowl, "M46 0V100"] },
  e: { w: 48, strokes: ["M1 74H48C48 58 38 50 25 50C10 50 0 60 0 75C0 90 10 100 26 100C35 100 42 97 47 90"] },
  f: { w: 36, strokes: ["M36 8C32 2 28 0 24 0C14 0 12 8 12 18V100", "M0 50H29"] },
  g: { w: 46, strokes: [bowl, "M46 50V126C46 144 36 150 24 150C14 150 6 146 2 138"] },
  h: { w: 42, strokes: ["M0 0V100", "M0 66C6 54 14 50 22 50C36 50 42 58 42 70V100"] },
  i: { w: 4, strokes: ["M2 50V100", "M2 30V31"] },
  j: { w: 22, strokes: ["M20 50V130C20 147 8 152 0 144", "M20 30V31"] },
  k: { w: 42, strokes: ["M0 0V100", "M38 50L0 78", "M13 69L42 100"] },
  l: { w: 4, strokes: ["M2 0V100"] },
  m: { w: 70, strokes: ["M0 50V100", "M0 66C4 54 12 50 19 50C31 50 35 58 35 70V100", "M35 66C39 54 47 50 54 50C66 50 70 58 70 70V100"] },
  n: { w: 42, strokes: ["M0 50V100", "M0 66C6 54 14 50 22 50C36 50 42 58 42 70V100"] },
  o: { w: 50, strokes: ["M25 50C10 50 0 60 0 75C0 90 10 100 25 100C40 100 50 90 50 75C50 60 40 50 25 50Z"] },
  p: { w: 48, strokes: ["M0 50V150", "M0 62C6 54 14 50 23 50C38 50 48 60 48 75C48 90 38 100 23 100C14 100 6 96 0 88"] },
  q: { w: 52, strokes: [bowl, "M46 50V150L54 140"] },
  r: { w: 28, strokes: ["M0 50V100", "M0 68C4 56 14 48 28 52"] },
  s: { w: 38, strokes: ["M36 58C32 52 26 50 19 50C8 50 2 55 2 62C2 78 38 70 38 87C38 95 30 100 19 100C10 100 4 97 0 91"] },
  t: { w: 32, strokes: ["M14 18V84C14 96 22 102 32 98", "M0 50H30"] },
  u: { w: 42, strokes: ["M0 50V80C0 94 8 100 20 100C30 100 38 96 42 86", "M42 50V100"] },
  v: { w: 42, strokes: ["M0 50L21 100L42 50"] },
  w: { w: 64, strokes: ["M0 50L16 100L32 58L48 100L64 50"] },
  x: { w: 40, strokes: ["M0 50L40 100", "M40 50L0 100"] },
  y: { w: 44, strokes: ["M0 50L22 99", "M44 50L6 150"] },
  z: { w: 40, strokes: ["M0 50H38L0 100H40"] },
  "0": { w: 60, strokes: ["M30 0C10 0 0 24 0 50C0 76 10 100 30 100C50 100 60 76 60 50C60 24 50 0 30 0Z"] },
  "1": { w: 26, strokes: ["M0 20L24 0V100"] },
  "2": { w: 58, strokes: ["M2 24C4 8 16 0 30 0C46 0 56 10 56 25C56 50 16 70 0 100H58"] },
  "3": { w: 58, strokes: ["M4 14C10 4 20 0 28 0C44 0 54 10 54 24C54 38 44 47 26 47C46 47 58 58 58 73C58 90 46 100 28 100C16 100 6 95 0 84"] },
  "4": { w: 62, strokes: ["M42 0L0 68H62", "M42 0V100"] },
  "5": { w: 58, strokes: ["M10 0L6 44C14 37 22 35 30 35C48 35 58 48 58 66C58 88 46 100 28 100C16 100 6 95 0 86", "M10 0H52"] },
  "6": { w: 56, strokes: ["M46 2C20 10 0 36 0 68C0 88 12 100 29 100C46 100 56 88 56 72C56 56 46 45 30 45C16 45 4 53 0 66"] },
  "7": { w: 56, strokes: ["M0 0H56L18 100"] },
  "8": { w: 58, strokes: ["M52 20C50 8 42 0 29 0C14 0 4 9 4 23C4 52 58 44 58 75C58 90 46 100 29 100C12 100 0 90 0 75C0 46 54 50 52 20Z"] },
  "9": { w: 56, strokes: ["M54 28C54 12 44 0 28 0C12 0 0 12 0 29C0 46 12 57 27 57C42 57 54 46 54 28C58 62 46 90 18 100"] },
  "!": { w: 4, strokes: ["M2 0V70", "M2 98V99"] },
  "?": { w: 48, strokes: ["M0 20C4 6 14 0 25 0C40 0 48 10 48 23C48 44 24 44 24 72", "M24 98V99"] },
  ".": { w: 4, strokes: ["M2 98V99"] },
  ",": { w: 8, strokes: ["M6 94L0 114"] },
  "'": { w: 4, strokes: ["M2 0V22"] },
  "-": { w: 34, strokes: ["M0 60H34"] },
  "&": { w: 72, strokes: ["M72 100L16 34C6 20 14 0 30 0C46 0 52 18 40 32C28 46 0 52 0 76C0 104 50 110 66 60"] },
};
const SPACE = 40;
/** Gap between letters, before the pen's own width. */
const GAP = 26;

export const hasGlyph = (ch: string) => ch === " " || ch in G;
/** Drop accents and anything the pen alphabet can't write. */
export const writable = (s: string) =>
  [...s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[\u2018\u2019]/g, "'").replace(/[\u2010-\u2015]/g, "-")].filter(hasGlyph).join("");

/** Width of a line of text at cap height 100. */
export function widthOf(s: string, gap = GAP): number {
  let x = 0;
  for (const [i, ch] of [...s].entries()) x += (ch === " " ? SPACE : (G[ch]?.w ?? 0)) + (i < s.length - 1 ? gap : 0);
  return x;
}

/** The pen strokes of a line of text at cap height 100, from x 0, in writing order. */
export function strokesOf(s: string, gap = GAP): Geo[] {
  const out: Geo[] = [];
  let x = 0;
  for (const ch of s) {
    for (const d of G[ch]?.strokes ?? []) out.push(place(geo(d), x, 0));
    x += (ch === " " ? SPACE : (G[ch]?.w ?? 0)) + gap;
  }
  return out;
}

export const descends = (s: string) => /[gjpqy,Q]/.test(s);
export const rises = (s: string) => /[^acegmnopqrsuvwxyz.,\- ]/.test(s);

/** Cut strokes into dashes, returned as one path. Every stroke starts and ends on a dash. */
export function dashes(strokes: Geo[], on: number, off: number): string {
  let d = "";
  for (const g of strokes)
    for (const poly of flatten(g, Math.max(0.6, on / 5))) {
      const pts = poly.closed ? [...poly.points, poly.points[0]] : poly.points;
      const len = pts.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
      if (len < on * 1.2) {
        d += toD([{ op: "M", p: pts[0] }, ...pts.slice(1).map((p) => ({ op: "L" as const, p: [...p] }))]);
        continue;
      }
      const n = Math.max(1, Math.round((len - on) / (on + off)));
      const gap = (len - on * (n + 1)) / n;
      const cuts: Array<[number, number]> = Array.from({ length: n + 1 }, (_, i) => [i * (on + gap), i * (on + gap) + on]);
      const at = walker(pts);
      for (const [a, b] of cuts) {
        const mid = Math.max(1, Math.round((b - a) / Math.max(0.6, on / 3)));
        const seg = Array.from({ length: mid + 1 }, (_, i) => at(a + ((b - a) * i) / mid));
        d += toD([{ op: "M", p: seg[0] }, ...seg.slice(1).map((p) => ({ op: "L" as const, p: [...p] }))]);
      }
    }
  return d;
}

/** Point at a distance along a line of points. */
export function walker(pts: Pt[]): (dist: number) => Pt {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return (dist) => {
    const t = Math.max(0, Math.min(cum[cum.length - 1], dist));
    let i = 1;
    while (i < cum.length - 1 && cum[i] < t) i++;
    const seg = cum[i] - cum[i - 1] || 1;
    const k = (t - cum[i - 1]) / seg;
    return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k];
  };
}

/** Break a phrase into balanced lines no wider than `max` letters. */
export function wrapWords(s: string, max: number): string[] {
  const words = s.trim().split(/\s+/);
  const lines: string[] = [];
  for (const w of words) {
    const last = lines[lines.length - 1];
    if (last && last.length + 1 + w.length <= max) lines[lines.length - 1] = `${last} ${w}`;
    else lines.push(w);
  }
  return lines;
}
