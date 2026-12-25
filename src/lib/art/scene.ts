import { randInt, shuffle, type Rng } from "@/lib/generators/rng";
import { FLOWER_NAMES, flower, pack, sprig, turn, type Disc } from "./flowers";
import type { Pt } from "./path";
import { CRAYONS, type Crayon } from "./colors";
import { butterfly, THINGS } from "./things";
import { arc, area, blob, box, clip, cloud, fit, floor, heart, open, oval, petal, poly, put, rectClip, scallop, shapeBounds, softStar, star, stroke, wave, type Art, type Shape, type Tone } from "./shapes";

/** Full pages for kids and "bold and easy" books: a subject in a setting, crowds of small drawings, and framed portraits. */

export type Setting = "meadow" | "farm" | "forest" | "jungle" | "safari" | "undersea" | "sea" | "sky" | "road" | "site" | "space" | "snow" | "spooky" | "party" | "sweets" | "cozy" | "prehistoric" | "fairytale" | "autumn" | "desert" | "garden" | "hearts";

/** Settings where the subject floats in the middle rather than standing on the ground. */
const FLOATING: Setting[] = ["undersea", "sky", "space", "sweets", "hearts"];

/** What colors the space behind everything. */
const BACKDROP: Partial<Record<Setting, Crayon>> = { space: "Purple", spooky: "Purple", party: "Yellow", sweets: "Yellow", hearts: "Pink", cozy: "Tan", desert: "Light blue", autumn: "Tan" };
const rad = (d: number) => (d * Math.PI) / 180;
const rnd = (rng: Rng, a: number, b: number) => a + rng() * (b - a);
const mirrorX = (shapes: Shape[], w: number) => put(shapes, w, 0, -1);

/* ---------------------------------- props --------------------------------- */
// Ground props stand on (0, 0) and grow up; sky props are centered on it. Sizes are for a page about 540 wide.

const puff = (w: number): Shape[] => [area(cloud(0, w * 0.2, w), "white"), stroke(`M${-w * 0.14} ${w * 0.06}C${-w * 0.08} ${w * 0.11} 0 ${w * 0.11} ${w * 0.05} ${w * 0.06}`, 0.7)];
const sunny = (r: number): Shape[] => [...Array.from({ length: 10 }, (_, i) => area(petal(r * 1.12 * Math.cos(rad(i * 36)), r * 1.12 * Math.sin(rad(i * 36)), r * 0.62, r * 0.32, i * 36, 0.4, 0.4), "sun")), area(oval(0, 0, r), "sun")];
const tuft = (s = 1): Shape[] => put([area(petal(-9, 0, 30, 9, -122, 0.4, 0), "leaf"), area(petal(9, 0, 30, 9, -58, 0.4, 0), "leaf"), area(petal(0, 2, 40, 11, -90, 0.4, 0), "leaf")], 0, 0, s);
const stemFlower = (rng: Rng, h: number): Shape[] => {
  const kind = randInt(rng, 0, 2);
  if (kind === 0) return sprig("tulip", 0, 0, h);
  return [area(box(-2, -h, 4, h, 0), "stem"), area(petal(0, -h * 0.2, h * 0.42, h * 0.17, -34, 0.5, 0.05), "leaf"), area(petal(0, -h * 0.34, h * 0.4, h * 0.17, -146, 0.5, 0.05), "leaf"), ...flower(FLOWER_NAMES[kind === 1 ? 0 : 4], 0, -h, h * 0.27, 0, 99)];
};
const roundTree = (h: number): Shape[] => put([area("M-10 0C-7 -20 -8 -40 -9 -56H9C8 -40 7 -20 10 0Z", "wood"), area(scallop(0, -96, 46, 46, 9, 0.22, 10), "leaf"), stroke("M-20 -102C-16 -96 -8 -96 -4 -102M8 -86C12 -80 20 -80 24 -86M4 -118C8 -112 14 -112 18 -118", 0.7)], 0, 0, h / 150);
const pine = (h: number, tone: Tone = "leaf"): Shape[] => put([area(box(-8, -22, 16, 22, 1), "wood"), area("M0 -96L46 -20C30 -12 14 -20 0 -14C-14 -20 -30 -12 -46 -20Z", tone), area("M0 -124L37 -60C24 -53 12 -60 0 -55C-12 -60 -24 -53 -37 -60Z", tone), area("M0 -150L27 -98C18 -92 9 -98 0 -93C-9 -98 -18 -92 -27 -98Z", tone)], 0, 0, h / 150);
const palm = (h: number): Shape[] => put([area("M-9 0C-6 -40 -4 -80 6 -112L16 -110C10 -80 8 -40 11 0Z", "wood"), stroke("M-7 -18H9M-6 -38H9M-4 -58H10M0 -78H11M3 -96H13", 0.7), ...[-172, -8, -146, -34, -112, -68].map((a) => area(petal(11, -112, 62, 21, a, 0.4, 0.05), "leaf")), area(oval(5, -106, 7), "wood"), area(oval(17, -105, 7), "wood")], 0, 0, h / 170);
const acacia = (h: number): Shape[] => put([area("M-7 0C-4 -30 -6 -56 -30 -88L-22 -92C-4 -70 0 -66 2 -60C8 -70 18 -80 32 -92L38 -86C16 -60 8 -30 9 0Z", "wood"), area(scallop(-30, -100, 40, 16, 9, 0.3), "leaf"), area(scallop(34, -106, 46, 18, 10, 0.28), "leaf"), area(scallop(2, -122, 40, 15, 9, 0.3), "leaf")], 0, 0, h / 140);
const rock = (w: number): Shape[] => put([area("M-50 0C-56 -26 -36 -46 -14 -42C2 -58 38 -48 44 -26C54 -20 56 -8 52 0Z", "metal"), stroke("M-18 -26C-10 -32 0 -32 6 -28M22 -14C28 -18 34 -18 38 -14", 0.7)], 0, 0, w / 104);
const barn = (h: number): Shape[] => put([area(box(-58, -74, 116, 74), "accent"), area("M-68 -70L-46 -108L0 -130L46 -108L68 -70L58 -66L40 -98L0 -118L-40 -98L-58 -66Z", "white"), area(box(-24, -48, 48, 48), "white"), stroke("M-24 -48L24 0M24 -48L-24 0M0 -48V0", 0.8), area(box(-13, -92, 26, 22, 2), "white"), stroke("M0 -92V-70M-13 -81H13", 0.7)], 0, 0, h / 130);
const fence = (w: number, h = 46): Shape[] => {
  const n = Math.max(2, Math.round(w / 34));
  return [area(box(0, -h * 0.72, w, h * 0.17), "white"), area(box(0, -h * 0.34, w, h * 0.17), "white"), ...Array.from({ length: n }, (_, i) => {
    const x = ((i + 0.5) * w) / n;
    return area(poly([[x - 8, 0], [x - 8, -h * 0.86], [x, -h], [x + 8, -h * 0.86], [x + 8, 0]]), "white");
  })];
};
const shroom = (h: number): Shape[] => put([area("M-14 0C-10 -18 -10 -32 -12 -44H12C10 -32 10 -18 14 0Z", "light"), area("M-44 -38C-42 -84 42 -84 44 -38C30 -30 -30 -30 -44 -38Z", "accent"), area(oval(-16, -54, 7, 6), "white", 0.8), area(oval(12, -60, 8, 7), "white", 0.8), area(oval(26, -45, 5, 4.4), "white", 0.8)], 0, 0, h / 74);
const seaweed = (h: number, lean = 1): Shape[] => put([area("M-8 0C-22 -26 8 -44 -8 -72C-20 -94 4 -108 2 -130C18 -108 4 -92 12 -72C22 -46 0 -28 10 0Z", "leaf"), stroke("M0 -6C-6 -30 8 -46 2 -72C-4 -92 6 -104 4 -116", 0.7)], 0, 0, (h / 130) * lean, 0, h / 130);
const coral = (h: number): Shape[] => put([area("M-10 0C-10 -20 -14 -30 -30 -36C-48 -42 -46 -66 -36 -66C-28 -66 -32 -52 -20 -50C-12 -50 -12 -62 -12 -74C-12 -92 -2 -98 4 -92C10 -86 6 -70 8 -56C18 -60 22 -66 22 -78C22 -88 36 -88 36 -76C36 -56 24 -44 12 -36C10 -24 10 -12 12 0Z", "accent"), area(oval(-3, -76, 2.6), "light", 0.6), area(oval(0, -30, 3), "light", 0.6), area(oval(-1, -52, 2.6), "light", 0.6)], 0, 0, h / 96);
const shell = (w: number): Shape[] => put([area("M0 0L-12 -6C-34 -14 -44 -40 -28 -56C-20 -64 -10 -64 0 -58C10 -64 20 -64 28 -56C44 -40 34 -14 12 -6Z", "blush"), stroke("M0 -4V-54M-6 -8L-26 -46M6 -8L26 -46M-3 -6L-13 -54M3 -6L13 -54", 0.7)], 0, 0, w / 76);
const bubble = (r: number): Shape[] => [area(oval(0, 0, r), "glass"), stroke(arc(0, 0, r * 0.6, r * 0.6, 195, 260), 0.7)];
const minnow = (w: number): Shape[] => put([area("M24 0L46 -16V16Z", "accent"), area("M-40 0C-26 -26 14 -26 32 0C14 26 -26 26 -40 0Z", "petal2"), stroke("M-14 -15C-6 -5 -6 5 -14 15", 0.7), { ...area(oval(-25, -4, 2.8), "dark"), fill: "ink", w: 0 }], 0, 0, w / 86);
const volcano = (h: number): Shape[] => put([area("M-120 0C-70 -20 -46 -90 -36 -126C-20 -134 20 -134 36 -126C46 -90 70 -20 120 0Z", "wood"), area("M-36 -126C-20 -134 20 -134 36 -126C40 -108 34 -94 26 -96C20 -98 22 -80 12 -80C4 -80 6 -100 -4 -100C-14 -100 -10 -84 -20 -84C-28 -84 -30 -108 -40 -110Z", "accent"), area(cloud(4, -140, 80), "white"), area(cloud(26, -168, 54), "white")], 0, 0, h / 190);
const cone = (h: number): Shape[] => put([area("M-8 -60H8L22 0H-22Z", "accent"), area("M-14 -34H14L18.5 -16H-18.5Z", "white", 0.8), area(box(-30, -8, 60, 9, 3), "accent")], 0, 0, h / 62);
const block = (rng: Rng, w: number, h: number): Shape[] => {
  const cols = Math.max(2, Math.round(w / 26));
  const rows = Math.max(2, Math.round(h / 34));
  const cw = w / cols;
  const rh = h / rows;
  const out: Shape[] = [area(box(-w / 2, -h, w, h), (["sky", "petal2", "blush", "light"] as Tone[])[randInt(rng, 0, 3)])];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) out.push(area(box(-w / 2 + c * cw + cw * 0.24, -h + r * rh + rh * 0.26, cw * 0.52, rh * 0.5, 2), "glass", 0.75));
  return out;
};
const lightPole = (h: number): Shape[] => put([area(box(-4, -80, 8, 80, 1), "metal"), area(box(-14, -132, 28, 60, 6), "dark"), area(oval(0, -118, 7), "accent", 0.8), area(oval(0, -102, 7), "sun", 0.8), area(oval(0, -86, 7), "leaf", 0.8)], 0, 0, h / 132);
const crater = (w: number): Shape[] => [area(oval(0, 0, w / 2, w * 0.17), "metal"), stroke(arc(0, w * 0.03, w * 0.34, w * 0.1, 190, 350), 0.7)];
const planetoid = (r: number, kind: number): Shape[] => (kind === 0 ? [area(petal(-r * 1.85, 0, r * 3.7, r * 0.8, 0, 0.5, 0.9), "sun"), area(oval(0, 0, r), "accent2"), area(`M${-r * 1.02} ${r * 0.04}C${-r * 0.4} ${r * 0.34} ${r * 0.4} ${r * 0.34} ${r * 1.02} ${r * 0.04}L${r * 1.5} ${r * 0.02}C${r * 0.8} ${r * 0.6} ${-r * 0.8} ${r * 0.6} ${-r * 1.5} ${r * 0.02}Z`, "sun")].map((s) => ({ ...s })) : kind === 1 ? [area(oval(0, 0, r), "accent"), area(oval(-r * 0.3, -r * 0.3, r * 0.24), "light", 0.8), area(oval(r * 0.35, r * 0.1, r * 0.17), "light", 0.8), area(oval(-r * 0.15, r * 0.42, r * 0.2), "light", 0.8)] : [area(oval(0, 0, r), "petal2"), stroke(wave(-r * 0.92, r * 0.92, -r * 0.28, r * 0.6, r * 0.09), 0.8), stroke(wave(-r * 0.92, r * 0.92, r * 0.26, r * 0.6, r * 0.09), 0.8)]);
const flake = (r: number): Shape[] => [0, 60, 120, 180, 240, 300].flatMap((a) => put([stroke(open([[0, 0], [r, 0]]), 1), stroke(open([[r * 0.74, -r * 0.26], [r * 0.5, 0], [r * 0.74, r * 0.26]]), 0.9)], 0, 0, 1, a));
const tomb = (h: number): Shape[] => put([area("M-32 0V-52C-32 -88 32 -88 32 -52V0Z", "metal"), stroke("M0 -62V-30M-11 -50H11", 1), area(box(-40, -9, 80, 10, 3), "metal")], 0, 0, h / 80);
const balloonOn = (h: number, tone: Tone): Shape[] => put([stroke("M0 -56C6 -40 -6 -26 0 0", 0.8), area(oval(0, -92, 28, 34), tone), area("M-5 -57H5L0 -66Z", tone), stroke(arc(0, -92, 18, 23, 200, 255), 0.8)], 0, 0, h / 126);
const bunting = (w: number, drop = 26): Shape[] => {
  const n = Math.max(5, Math.round(w / 62));
  const y = (x: number) => 4 * drop * (x / w) * (1 - x / w);
  return [stroke(open(Array.from({ length: 25 }, (_, i): Pt => [(i * w) / 24, y((i * w) / 24)])), 1), ...Array.from({ length: n }, (_, i) => {
    const a = ((i + 0.1) * w) / n;
    const b = ((i + 0.9) * w) / n;
    return area(poly([[a, y(a)], [b, y(b)], [(a + b) / 2, y((a + b) / 2) + 42]]), (["accent", "sun", "accent2"] as Tone[])[i % 3]);
  })];
};
/** Small copies of a drawing need lighter lines, or they fill in. */
const thin = (shapes: Shape[], k = 0.62): Shape[] => shapes.map((s) => ({ ...s, w: s.w * k }));
const fallen = (s: number, rot: number): Shape[] => put([area(petal(-20, 0, 40, 22, 0, 0.5, 0.1), "accent"), stroke("M-24 0H14M-6 0L2 -6M-6 0L2 6", 0.7)], 0, 0, s, rot);

/* --------------------------------- settings ------------------------------- */

interface Room {
  back: Shape[];
  front: Shape[];
}

/** Where small things may go: clear of the subject's oval. */
type Keep = { cx: number; cy: number; rx: number; ry: number };

function build(setting: Setting, rng: Rng, w: number, h: number, keep: Keep, busy: number): Room {
  const u = Math.min(w, h * 0.8) / 540;
  const back: Shape[] = [];
  const front: Shape[] = [];
  const gy = h * 0.66;
  const hill = (y: number, bump: number, tone: Tone = "ground") => {
    const a = rnd(rng, 0.15, 0.4) * w;
    back.push(area(`M${-20} ${y + bump * 0.3}C${a * 0.6} ${y - bump} ${a * 1.5} ${y - bump} ${w * 0.55} ${y}C${w * 0.72} ${y + bump * 0.5} ${w * 0.84} ${y - bump * 0.8} ${w + 20} ${y - bump * 0.2}V${h + 20}H-20Z`, tone));
  };
  const at = (to: Shape[], x: number, y: number, s: Shape[]) => to.push(...put(s, x, y));
  const free = (x: number, y: number, r: number) => ((x - keep.cx) / (keep.rx + r)) ** 2 + ((y - keep.cy) / (keep.ry + r)) ** 2 > 1;
  /** Small things sprinkled in the open space, `y0` to `y1` down the page. */
  const sprinkle = (y0: number, y1: number, sizes: Array<{ r: number; n: number }>, one: (r: number, i: number) => Shape[]) => {
    const discs = pack(rng, w, (y1 - y0) * h, sizes.map((s) => ({ r: s.r * u, n: Math.round(s.n * (0.55 + busy * 0.75)) })), { gap: 12 * u, inside: (x, y, r) => free(x, y + y0 * h, r) });
    discs.forEach((d, i) => at(back, d.x, d.y + y0 * h, one(d.r, i)));
  };
  const clouds = (n: number) => {
    const spots = shuffle(rng, [
      [0.2, 0.09],
      [0.78, 0.13],
      [0.12, 0.3],
      [0.88, 0.33],
      [0.5, 0.06],
    ]).slice(0, n);
    for (const [x, y] of spots) at(back, x * w, y * h + rnd(rng, -8, 8), puff(rnd(rng, 96, 136) * u));
  };
  const corners = (one: (i: number) => Shape[], n = 2, yy = 0.985) => {
    const xs = shuffle(rng, [0.07, 0.17, 0.83, 0.93, 0.27, 0.73]).slice(0, n + Math.round(busy * 2));
    xs.forEach((x, i) => at(front, x * w, h * (yy - (i % 2) * 0.012), one(i)));
  };
  const sunAt = (left = rng() < 0.5) => at(back, left ? w * 0.13 : w * 0.87, h * 0.1, sunny(32 * u));

  switch (setting) {
    case "meadow":
    case "garden": {
      sunAt();
      clouds(2);
      if (setting === "meadow") hill(gy - 26 * u, 46 * u);
      if (setting === "meadow" && rng() < 0.7) at(back, w * (rng() < 0.5 ? 0.1 : 0.9), gy + 6 * u, roundTree(170 * u));
      hill(gy + 20 * u, 26 * u);
      if (busy > 0.3) at(back, w * rnd(rng, 0.1, 0.24), h * rnd(rng, 0.24, 0.4), thin(put(butterfly(), 0, 0, 0.3 * u, -14), 0.55));
      corners((i) => (i % 3 === 2 ? tuft(u * 1.2) : stemFlower(rng, rnd(rng, 78, 116) * u)), setting === "garden" ? 5 : 3);
      break;
    }
    case "farm":
      sunAt(false);
      clouds(2);
      hill(gy - 30 * u, 40 * u);
      at(back, w * 0.17, gy + 10 * u, barn(158 * u));
      at(back, w * 0.62, gy + 22 * u, fence(w * 0.42, 54 * u));
      hill(gy + 24 * u, 14 * u);
      corners((i) => (i % 2 ? tuft(u * 1.2) : stemFlower(rng, 70 * u)), 3);
      break;
    case "forest": {
      const t = rng() < 0.5;
      hill(gy - 30 * u, 30 * u);
      for (const [x, s] of [
        [0.07, 260],
        [0.25, 196],
        [0.93, 270],
        [0.76, 200],
      ])
        at(back, x * w, gy + 14 * u, (t ? pine : roundTree)(s * u));
      clouds(1);
      hill(gy + 22 * u, 16 * u);
      corners((i) => (i % 3 === 0 ? shroom(62 * u) : i % 3 === 1 ? tuft(u * 1.3) : thin(sprig("fern", 0, 0, 100 * u))), 3);
      break;
    }
    case "jungle":
      for (const [x, y, a, l] of [
        [0, 0, 30, 170],
        [0, 0.02, 68, 150],
        [1, 0, 150, 170],
        [1, 0.02, 112, 150],
        [0, 0.36, -8, 126],
        [1, 0.36, 188, 126],
      ])
        back.push(...sprig(rng() < 0.6 ? "monstera" : "leaf", x * w, y * h, l * u, a));
      hill(gy + 16 * u, 20 * u);
      corners((i) => (i % 2 ? thin(sprig("fern", 0, 0, 120 * u)) : sprig("monstera", 0, 4, 92 * u)), 4);
      break;
    case "safari":
      sunAt();
      clouds(1);
      hill(gy - 16 * u, 24 * u);
      at(back, w * (rng() < 0.5 ? 0.13 : 0.87), gy + 4 * u, acacia(206 * u));
      hill(gy + 24 * u, 12 * u);
      corners((i) => (i % 3 === 1 ? rock(80 * u) : tuft(u * 1.5)), 3);
      break;
    case "undersea": {
      back.push(area(floor(wave(-20, w + 20, h * 0.86, 120 * u, 12 * u), h + 20), "sun"));
      sprinkle(0.02, 0.8, [{ r: 40, n: 3 }, { r: 15, n: 6 }, { r: 8, n: 9 }], (r, i) => (r > 30 * u ? put(minnow(r * 1.9), 0, 0, i % 2 ? 1 : -1) : bubble(r)));
      at(front, w * 0.07, h * 1.0, seaweed(rnd(rng, 150, 210) * u));
      at(front, w * 0.16, h * 1.01, seaweed(rnd(rng, 100, 140) * u, -1));
      at(front, w * 0.93, h * 1.0, rng() < 0.5 ? seaweed(180 * u, -1) : coral(150 * u));
      at(front, w * 0.8, h * 1.005, coral(92 * u));
      at(front, w * rnd(rng, 0.24, 0.3), h * 0.975, rng() < 0.5 ? shell(52 * u) : put([area(softStar(0, 0, 84), "accent"), ...[0, 72, 144, 216, 288].map((a) => area(oval(46 * Math.sin(rad(a)), -46 * Math.cos(rad(a)), 9), "light", 0.8))], 0, -22 * u, 0.32 * u));
      break;
    }
    case "sea": {
      sunAt();
      clouds(3);
      back.push(area(floor(wave(-30, w + 30, gy + 6 * u, 92 * u, 12 * u), h + 20), "water"));
      front.push(area(floor(wave(-60, w + 60, h * 0.86, 104 * u, 14 * u), h + 20), "water"));
      front.push(area(floor(wave(-20, w + 20, h * 0.93, 92 * u, 12 * u), h + 20), "water"));
      break;
    }
    case "sky":
      if (rng() < 0.6) sunAt();
      sprinkle(0.02, 0.97, [{ r: 60, n: 6 }, { r: 38, n: 5 }, { r: 13, n: 5 }], (r, i) => (r > 24 * u ? puff(r * 1.85) : i % 2 ? [area(softStar(0, 0, r), "sun")] : [area(heart(0, 0, r), "accent")]));
      break;
    case "road": {
      sunAt();
      clouds(2);
      if (rng() < 0.55) {
        let x = w * 0.02;
        while (x < w) {
          const bw = rnd(rng, 62, 104) * u;
          at(back, x + bw / 2, gy + 20 * u, block(rng, bw, rnd(rng, 110, 230) * u));
          x += bw + rnd(rng, 2, 10) * u;
        }
      } else {
        hill(gy - 24 * u, 40 * u);
        at(back, w * 0.12, gy + 8 * u, roundTree(150 * u));
        at(back, w * 0.9, gy + 8 * u, roundTree(180 * u));
      }
      back.push(area(box(-20, gy + 16 * u, w + 40, h), "metal"));
      back.push(area(box(-20, gy + 16 * u, w + 40, 13 * u), "ground"));
      const dy = h * 0.93;
      for (let i = 0; i < 6; i++) front.push(area(box(w * (i / 5.6) + 8 * u, dy, w * 0.1, 9 * u, 2), "white"));
      if (busy > 0.4) at(back, w * (rng() < 0.5 ? 0.06 : 0.94), gy + 26 * u, lightPole(150 * u));
      break;
    }
    case "site":
      clouds(2);
      hill(gy - 30 * u, 70 * u, "wood");
      hill(gy + 18 * u, 16 * u, "wood");
      corners((i) => (i % 2 ? rock(66 * u) : cone(66 * u)), 3);
      break;
    case "space": {
      const ground = rng() < 0.45;
      if (ground) back.push(area(floor(wave(-40, w + 40, h * 0.84, 210 * u, 14 * u), h + 20), "metal"));
      sprinkle(0.02, ground ? 0.8 : 0.98, [{ r: 40, n: 4 }, { r: 26, n: 4 }, { r: 13, n: 9 }, { r: 6, n: 12 }], (r, i) => (r > 30 * u ? planetoid(r * 0.62, 0) : r > 20 * u ? planetoid(r, 1 + (i % 2)) : r > 10 * u ? [area(softStar(0, 0, r, i * 17), "sun")] : [area(oval(0, 0, r * 0.55), "sun", 0.8)]));
      if (ground) {
        at(front, w * 0.12, h * 0.93, crater(96 * u));
        at(front, w * 0.86, h * 0.91, crater(76 * u));
        at(front, w * 0.72, h * 0.97, crater(54 * u));
      }
      break;
    }
    case "snow":
      sprinkle(0.02, 0.6, [{ r: 22, n: 6 }, { r: 12, n: 8 }, { r: 5, n: 14 }], (r) => (r > 9 * u ? flake(r) : [area(oval(0, 0, r), "white", 0.8)]));
      hill(gy - 22 * u, 44 * u, "white");
      at(back, w * 0.09, gy + 14 * u, pine(rnd(rng, 190, 240) * u));
      at(back, w * 0.91, gy + 14 * u, pine(rnd(rng, 170, 230) * u));
      if (busy > 0.5) at(back, w * 0.24, gy + 4 * u, pine(120 * u));
      hill(gy + 22 * u, 18 * u, "white");
      break;
    case "spooky":
      sprinkle(0.03, 0.5, [{ r: 38, n: 3 }, { r: 10, n: 8 }], (r, i) => (r > 20 * u ? thin(put(THINGS.bat.draw(), 0, 0, (r / 118) * 1.25)) : [area(softStar(0, 0, r, i * 20), "sun")]));
      at(back, w * (rng() < 0.5 ? 0.24 : 0.76), h * 0.15, [area(oval(0, 0, 62 * u), "sun"), area(oval(-20 * u, -14 * u, 11 * u), "light", 0.8), area(oval(18 * u, 16 * u, 14 * u), "light", 0.8), area(oval(14 * u, -26 * u, 7 * u), "light", 0.8)]);
      hill(gy - 4 * u, 40 * u);
      at(back, w * 0.11, gy + 22 * u, tomb(104 * u));
      at(back, w * 0.9, gy + 22 * u, tomb(88 * u));
      hill(gy + 26 * u, 14 * u);
      corners((i) => (i % 2 ? tuft(u * 1.3) : thin(put(THINGS.pumpkin.draw(), 0, -40 * u, 0.48 * u), 0.7)), 2);
      break;
    case "party":
      sprinkle(0.14, 0.68, [{ r: 11, n: 12 }, { r: 6, n: 12 }], (r, i) => (r > 9 * u ? [area(softStar(0, 0, r, i * 25), "sun")] : [area(oval(0, 0, r * 0.8), "accent", 0.85)]));
      at(back, 0, h * 0.02, bunting(w, 40 * u));
      for (const [x, s, t] of [
        [0.09, 190, "accent"],
        [0.2, 150, "sun"],
        [0.91, 200, "accent2"],
        [0.8, 156, "petal"],
      ] as Array<[number, number, Tone]>)
        at(back, x * w, h * 0.56, balloonOn(s * u, t));
      back.push(area(box(-20, h * 0.8, w + 40, h), "blush"));
      corners((i) => (i % 2 ? thin(put(THINGS.cupcake.draw(), 0, -38 * u, 0.42 * u), 0.7) : thin(put(THINGS.present.draw(), 0, -38 * u, 0.44 * u), 0.7)), 2);
      break;
    case "sweets":
    case "hearts":
      sprinkle(0.02, 0.98, [{ r: 30, n: 7 }, { r: 18, n: 12 }, { r: 9, n: 16 }], (r, i) => (setting === "hearts" ? (r > 24 * u ? [area(heart(0, 0, r, (i % 5) * 9 - 18), "blush"), area(heart(0, -r * 0.03, r * 0.62, (i % 5) * 9 - 18), "accent", 0.85)] : r > 12 * u ? [area(heart(0, 0, r, (i % 5) * 9 - 18), "accent")] : [area(oval(0, 0, r * 0.7), "sun", 0.85)]) : r > 24 * u ? (i % 2 ? flower(FLOWER_NAMES[(i * 3) % FLOWER_NAMES.length], 0, 0, r, 0, 99) : [area(softStar(0, 0, r, i * 11), "sun")]) : r > 12 * u ? (i % 3 === 0 ? [area(heart(0, 0, r, (i % 5) * 9 - 18), "accent")] : i % 3 === 1 ? [area(softStar(0, 0, r, i * 23), "sun")] : [area(oval(0, 0, r * 0.8), "accent2"), area(oval(0, 0, r * 0.4), "light", 0.8)]) : [area(oval(0, 0, r * 0.7), "accent2", 0.85)]));
      break;
    case "cozy": {
      const fy = h * 0.74;
      at(back, 0, h * 0.012, bunting(w, 34 * u));
      // A window on one side, a shelf with books and a plant on the other.
      const left = rng() < 0.5;
      const win: Shape[] = [area(box(-66, -84, 132, 168, 6), "wood"), area(box(-54, -72, 108, 144, 3), "sky"), ...put([area(oval(18, -34, 16), "sun", 0.8), area(cloud(-16, 18, 56), "white", 0.8)], 0, 0), stroke("M0 -72V72M-54 0H54", 1), area(box(-76, 80, 152, 12, 4), "wood")];
      const shelf: Shape[] = [area(box(-70, 0, 140, 10, 3), "wood"), ...[0, 1, 2, 3].map((i) => area(box(-58 + i * 16, -44 - (i % 3) * 7, 14, 44 + (i % 3) * 7, 1), (["accent", "accent2", "sun", "petal"] as Tone[])[i])), ...put(THINGS.houseplant.draw().slice(0, -5), 40, -38, 0.4)];
      at(back, left ? w * 0.19 : w * 0.81, h * 0.32, put(win, 0, 0, u * 1.05));
      at(back, left ? w * 0.83 : w * 0.17, h * 0.32, put(shelf, 0, 0, u * 1.05));
      back.push(area(box(-20, fy, w + 40, h), "wood"));
      back.push(area(scallop(w / 2, h * 0.875, w * 0.42, h * 0.075, 30, 0.07), "blush"), area(oval(w / 2, h * 0.875, w * 0.37, h * 0.058), "light", 0.9));
      break;
    }
    case "prehistoric":
      clouds(1);
      hill(gy - 20 * u, 26 * u);
      at(back, w * (rng() < 0.5 ? 0.74 : 0.28), gy + 4 * u, volcano(260 * u));
      at(back, w * 0.07, gy + 12 * u, palm(270 * u));
      at(back, w * 0.93, gy + 16 * u, palm(220 * u));
      hill(gy + 24 * u, 14 * u);
      corners((i) => (i % 2 ? thin(sprig("fern", 0, 0, 112 * u)) : rock(72 * u)), 3);
      break;
    case "fairytale":
      sprinkle(0.02, 0.6, [{ r: 15, n: 8 }, { r: 8, n: 10 }], (r, i) => [area(softStar(0, 0, r, i * 13), "sun")]);
      if (rng() < 0.5) at(back, w * 0.5, h * 0.34, put(THINGS.rainbow.draw().slice(0, 5), 0, 0, 2.5 * u));
      clouds(3);
      if (rng() < 0.5) at(back, w * (rng() < 0.5 ? 0.15 : 0.85), gy - 30 * u, put(THINGS.castle.draw(), 0, -78 * u, 0.86 * u));
      hill(gy, 40 * u);
      hill(gy + 28 * u, 14 * u);
      corners((i) => (i % 3 === 1 ? shroom(66 * u) : stemFlower(rng, 84 * u)), 3);
      break;
    case "autumn":
      sprinkle(0.02, 0.62, [{ r: 24, n: 9 }, { r: 14, n: 10 }], (r, i) => fallen(r / 22, i * 47));
      hill(gy - 20 * u, 30 * u);
      at(back, w * (rng() < 0.5 ? 0.1 : 0.9), gy + 10 * u, roundTree(250 * u));
      hill(gy + 22 * u, 16 * u);
      corners((i) => (i % 3 === 0 ? thin(put(THINGS.pumpkin.draw().slice(0, 4), 0, -40 * u, 0.48 * u), 0.8) : i % 3 === 1 ? shroom(58 * u) : fallen(1.1 * u, i * 60)), 3);
      break;
    case "desert":
      sunAt();
      clouds(1);
      hill(gy - 20 * u, 46 * u, "sun");
      at(back, w * 0.11, gy + 10 * u, put(THINGS.cactus.draw().slice(0, 4), 0, -62 * u, 1.05 * u));
      hill(gy + 22 * u, 22 * u, "sun");
      corners((i) => (i % 2 ? rock(70 * u) : tuft(u * 1.2)), 3);
      break;
  }
  return { back, front };
}

/* ---------------------------------- pages --------------------------------- */

const border = (w: number, h: number): Shape => stroke(box(0, 0, w, h), 1.1);

export interface SceneOptions {
  setting: Setting | null;
  /** 0 = just the subject, 1 = a full scene. */
  busy: number;
  /** A smaller friend beside the subject. */
  friend?: Shape[];
  mirrored?: boolean;
  frame?: boolean;
  /** Where the subject goes, as shares of the page; without it the subject fills the middle. */
  room?: { x: number; y: number; w: number; h: number };
  /** Drawn over the scenery and behind the subject (a cover's title band, which the subject pops out of). */
  behind?: Shape[];
}

/** One big subject, in its setting. */
export function scenePage(rng: Rng, w: number, h: number, subject: Shape[], opts: SceneOptions): Art {
  const { setting, busy, friend, mirrored, frame = true, room: given, behind: band = [] } = opts;
  const face = mirrored ? mirrorX(subject, 0) : subject;
  if (!setting) return { w, h, shapes: fit(face, w * 0.05, h * 0.05, w * 0.9, h * 0.9) };
  const floats = FLOATING.includes(setting);
  const sb = shapeBounds(face);
  const aspect = (sb.x1 - sb.x0) / (sb.y1 - sb.y0);
  const room = floats ? { x: w * 0.12, y: h * 0.2, w: w * 0.76, h: h * 0.6 } : { x: w * 0.13, y: h * 0.17, w: w * 0.74, h: h * 0.72 };
  if (given) Object.assign(room, { x: given.x * w, y: given.y * h, w: given.w * w, h: given.h * h });
  if (friend) {
    room.x = w * 0.07;
    room.w = w * 0.62;
  } else if (given) {
    // The caller has already made room.
  } else if (aspect > 1.15) {
    // Long subjects may use the whole width.
    room.x = w * 0.06;
    room.w = w * 0.88;
  }
  let main = fit(face, room.x, room.y, room.w, room.h);
  const mb = shapeBounds(main);
  // Standing subjects keep their feet on the ground.
  if (!floats) main = put(main, 0, room.y + room.h - mb.y1);
  const b = shapeBounds(main);
  const keep = { cx: (b.x0 + b.x1) / 2, cy: (b.y0 + b.y1) / 2, rx: ((b.x1 - b.x0) / 2) * (aspect > 1.4 ? 1 : 1.08), ry: ((b.y1 - b.y0) / 2) * 1.1 };
  const set = build(setting, rng, w, h, keep, busy);
  const group = [...main];
  if (friend) {
    const f = fit(friend, w * 0.63, h * 0.5, w * 0.33, h * 0.42);
    const fb = shapeBounds(f);
    group.push(...put(f, 0, floats ? 0 : h * 0.93 - fb.y1));
  }
  const behind: Shape = { ...area(box(0, 0, w, h), "sky", 0), color: CRAYONS[BACKDROP[setting] ?? "Light blue"] };
  const all = [behind, ...set.back, ...band, ...group, ...set.front];
  return { w, h, shapes: frame ? [...clip(all, rectClip(0, 0, w, h)), border(w, h)] : clip(all, rectClip(0, 0, w, h)) };
}

/** Lots of small drawings packed together, edge to edge. */
export function crowdPage(rng: Rng, w: number, h: number, subjects: Array<() => Shape[]>, busy: number, frame = true): Art {
  const u = Math.min(w, h);
  const discs = pack(rng, w, h, [{ r: u * 0.2, n: 7 }, { r: u * 0.15, n: 9 }, { r: u * 0.115, n: 14 }], { gap: u * 0.008 });
  const small = pack(rng, w, h, [{ r: u * 0.042, n: Math.round(10 + busy * 12) }, { r: u * 0.022, n: Math.round(16 + busy * 16) }], { gap: u * 0.012, taken: discs });
  const order = shuffle(rng, subjects);
  const shapes: Shape[] = [];
  small.forEach((d, i) => shapes.push(...(d.r > u * 0.03 ? (i % 3 === 0 ? [area(heart(d.x, d.y, d.r, (i % 5) * 9 - 18), "accent")] : i % 3 === 1 ? [area(softStar(d.x, d.y, d.r, i * 19), "sun")] : flower("daisy", d.x, d.y, d.r, i * 20, 9999)) : [area(oval(d.x, d.y, d.r * 0.72), "accent2", 0.85)])));
  discs.forEach((d: Disc, i) => {
    const g = put(order[i % order.length](), 0, 0, 1, rnd(rng, -9, 9));
    const f = fit(g, d.x - d.r, d.y - d.r, d.r * 2, d.r * 2);
    shapes.push(...(d.r < u * 0.13 ? thin(f, 0.78) : f));
  });
  return { w, h, shapes: frame ? [...shapes, border(w, h)] : shapes };
}

/** A subject in a round window, with a patterned border. */
export function windowPage(rng: Rng, w: number, h: number, subject: Shape[], setting: Setting | null, busy: number): Art {
  const R = Math.min(w, h) * 0.46;
  const cx = w / 2;
  const cy = h / 2;
  const style = randInt(rng, 0, 2);
  const shapes: Shape[] = [];
  const spots = pack(rng, w, h, [{ r: R * 0.14, n: 16 }, { r: R * 0.075, n: 26 }, { r: R * 0.04, n: 30 }], { gap: 6, inside: (x, y, r) => Math.hypot(x - cx, y - cy) > R * 1.09 + r });
  spots.forEach((d, i) => shapes.push(...(d.r > R * 0.1 ? (style === 0 ? flower(FLOWER_NAMES[i % FLOWER_NAMES.length], d.x, d.y, d.r, turn(rng), 99) : style === 1 ? [area(softStar(d.x, d.y, d.r, i * 17), "sun"), area(softStar(d.x, d.y, d.r * 0.55, i * 17), "light", 0.8)] : [area(heart(d.x, d.y, d.r * 0.9, (i % 5) * 10 - 20), "accent"), area(heart(d.x, d.y, d.r * 0.5, (i % 5) * 10 - 20), "light", 0.8)]) : d.r > R * 0.06 ? [area(oval(d.x, d.y, d.r * 0.8), "accent2"), area(oval(d.x, d.y, d.r * 0.36), "light", 0.8)] : [area(oval(d.x, d.y, d.r * 0.7), "sun", 0.85)])));
  shapes.push(area(scallop(cx, cy, R * 1.0, R * 1.0, 28, 0.07), "petal2"), area(oval(cx, cy, R * 0.93), "light"));
  // The scene inside, cut to the circle.
  const r = R * 0.93;
  const inner = scenePage(rng, r * 2, r * 2, subject, { setting, busy: busy * 0.5, frame: false });
  const ring = Array.from({ length: 72 }, (_, i): Pt => [cx + r * Math.cos((i * 2 * Math.PI) / 72), cy + r * Math.sin((i * 2 * Math.PI) / 72)]);
  shapes.push(...clip(put(inner.shapes, cx - r, cy - r), ring), stroke(oval(cx, cy, r), 1.1), border(w, h));
  return { w, h, shapes };
}

/** Six (or four) little drawings in tiles, like a sticker sheet. */
export function tilesPage(rng: Rng, w: number, h: number, subjects: Array<() => Shape[]>): Art {
  const cols = 2;
  const rows = h / w > 1.12 ? 3 : 2;
  const gap = w * 0.03;
  const tw = (w - gap * (cols - 1)) / cols;
  const th = (h - gap * (rows - 1)) / rows;
  const shapes: Shape[] = [];
  const pickd = shuffle(rng, subjects);
  for (let i = 0; i < rows * cols; i++) {
    const x = (i % cols) * (tw + gap);
    const y = Math.floor(i / cols) * (th + gap);
    const s = Math.min(tw, th);
    shapes.push(area(box(x, y, tw, th, s * 0.09), (["sky", "blush", "light", "ground"] as Tone[])[i % 4]));
    if (i % 3 === 0) shapes.push(area(oval(x + tw / 2, y + th / 2, s * 0.44), "light", 0.85));
    else if (i % 3 === 1) shapes.push(area(star(x + tw / 2, y + th / 2, s * 0.48, 0.8, 12), "light", 0.85));
    else shapes.push(area(blob(x + tw / 2, y + th / 2, s * 0.44, s * 0.42, 0.7), "light", 0.85));
    shapes.push(...fit(pickd[i % pickd.length](), x + (tw - s * 0.84) / 2, y + (th - s * 0.84) / 2, s * 0.84, s * 0.84));
  }
  return { w, h, shapes };
}

/* ------------------------------ first coloring ---------------------------- */

/** Big and little: a grown-up and a baby. */
export function babyPage(w: number, h: number, subject: Shape[]): Art {
  const big = fit(subject, w * 0.04, h * 0.08, w * 0.66, h * 0.8);
  const base = shapeBounds(big).y1;
  const small = fit(mirrorX(subject, 0), w * 0.62, h * 0.4, w * 0.34, h * 0.4);
  return { w, h, shapes: [...big, ...put(small, 0, base - shapeBounds(small).y1)] };
}

/** One drawing in a big simple frame. */
export function framePage(w: number, h: number, subject: Shape[], kind: number): Art {
  const R = Math.min(w, h) * 0.47;
  const [cx, cy] = [w / 2, h / 2];
  const frame = kind === 0 ? [area(scallop(cx, cy, R, R, 14, 0.12), "petal2"), area(oval(cx, cy, R * 0.86), "light")] : kind === 1 ? [area(oval(cx, cy, R), "sun"), area(oval(cx, cy, R * 0.86), "light")] : [area(blob(cx, cy, R, R * 1.08, 0.75), "accent2"), area(blob(cx, cy, R * 0.87, R * 0.95, 0.75), "light")];
  const s = R * (kind === 2 ? 1.36 : 1.2);
  return { w, h, shapes: [...frame, ...fit(subject, cx - s / 2, cy - s / 2, s, s)] };
}

/** One drawing with a few big stars or hearts around it. */
export function skyPage(w: number, h: number, subject: Shape[], what: "star" | "heart"): Art {
  const r = w * 0.075;
  const one = (x: number, y: number, k: number, rot: number) => area(what === "star" ? softStar(x * w, y * h, r * k, rot) : heart(x * w, y * h, r * k, rot), what === "star" ? "sun" : "accent");
  return { w, h, shapes: [one(0.13, 0.1, 1.1, -12), one(0.5, 0.07, 0.8, 8), one(0.87, 0.11, 1.1, 14), one(0.1, 0.9, 0.9, 10), one(0.9, 0.9, 1, -10), one(0.5, 0.94, 0.8, 0), ...fit(subject, w * 0.1, h * 0.19, w * 0.8, h * 0.64)] };
}
