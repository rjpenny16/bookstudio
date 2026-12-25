import type { Rng } from "@/lib/generators/rng";
import { geo, type Geo } from "./path";
import { arc, area, blank, blob, box, heart, ink, oval, petal, put, scallop, star, stroke, type Shape, type Tone } from "./shapes";

/**
 * Animals. Every one is a head (ears, markings, face) that can sit, walk or
 * lie down on a shared body, so a whole book of animals comes out in one
 * consistent style. Heads are drawn around (0, 0), about 100 wide.
 */

type Ears = "point" | "round" | "long" | "flop" | "fold" | "side" | "leaf" | "fluff" | "elephant" | "tuft" | "none";
type Nose = "small" | "big" | "snout" | "wide" | "none";
type Tail = "cat" | "fluffy" | "bushy" | "bun" | "curl" | "tuft" | "mane" | "stub" | "striped" | "none";

export interface Critter {
  name: string;
  ears: Ears;
  nose: Nose;
  tail: Tail;
  /** Drawn over the head but under the face. */
  marks?: () => Shape[];
  /** Behind the head (manes). */
  behind?: () => Shape[];
  /** In front of everything on the head (horns, hair). */
  top?: () => Shape[];
  /** Markings on a body `rx` x `ry`. */
  coat?: "spots" | "stripes" | "wool" | "patches" | "spikes";
  whiskers?: boolean;
  belly?: boolean;
  hoof?: boolean;
  /** Poses that suit it, best first. */
  poses?: Pose[];
  head?: { rx: number; ry: number; sq?: number };
  eyes?: { x?: number; y?: number; r?: number };
  mouthY?: number;
}

export type Pose = "sit" | "walk" | "lie";

const mirror = (shapes: Shape[]): Shape[] => [...shapes, ...put(shapes, 0, 0, -1)];

/* ---------------------------------- head ---------------------------------- */

function ears(kind: Ears): Shape[] {
  switch (kind) {
    case "point":
      return mirror([area("M-46 -14C-52 -40 -50 -62 -44 -68C-38 -70 -20 -54 -10 -40Z"), area("M-40 -28C-43 -44 -42 -54 -40 -56C-36 -56 -26 -47 -20 -40Z", "blush", 0.8)]);
    case "round":
      return mirror([area(oval(-36, -36, 17)), area(oval(-36, -35, 9.5), "blush", 0.8)]);
    case "long":
      return mirror([area(oval(-19, -66, 12.5, 37, -7)), area(oval(-19, -63, 6.2, 26, -7), "blush", 0.8)]);
    case "flop":
      return [];
    case "fold":
      return mirror([area("M-46 -22C-52 -44 -46 -56 -38 -58C-26 -56 -16 -48 -12 -40Z")]);
    case "side":
      return mirror([area(oval(-55, -4, 19, 20)), area(oval(-55, -4, 11.5, 12.5), "light", 0.8)]);
    case "leaf":
      return mirror([area(petal(-40, -16, 40, 24, 198, 0.5, 0.35)), area(petal(-46, -17.5, 27, 12, 198, 0.5, 0.2), "blush", 0.8)]);
    case "fluff":
      return mirror([area(scallop(-49, -24, 24, 24, 9, 0.18, 10)), area(oval(-48, -23, 12, 13), "blush", 0.8)]);
    case "elephant":
      return mirror([area("M-36 -30C-60 -52 -98 -44 -98 -8C-98 26 -72 44 -54 34C-44 28 -40 16 -40 6Z"), area("M-46 -22C-62 -36 -86 -30 -87 -6C-88 16 -70 30 -58 24C-50 18 -48 8 -47 0Z", "blush", 0.8)]);
    case "tuft":
      return mirror([area("M-42 -20C-50 -42 -50 -56 -46 -62C-36 -58 -22 -48 -14 -40Z")]);
    default:
      return [];
  }
}

export function eyes(x = 20, y = 0, r = 6.4): Shape[] {
  return mirror([ink(oval(-x, y, r, r * 1.2)), blank(oval(-x + r * 0.28, y - r * 0.45, r * 0.36))]);
}

const smile = (y: number, w = 9): Shape => stroke(`M0 ${y - 3}V${y + 1}M${-w} ${y - 1}C${-w} ${y + 8} 0 ${y + 8} 0 ${y + 1}C0 ${y + 8} ${w} ${y + 8} ${w} ${y - 1}`, 0.9);
const cheeks = (x = 33, y = 14): Shape[] => mirror([area(oval(-x, y, 7, 4.6), "blush", 0.65)]);

function nose(kind: Nose): Shape[] {
  switch (kind) {
    case "small":
      return [ink("M-6 9.5C-6 7 6 7 6 9.5C6 12.5 2 15.5 0 15.5C-2 15.5 -6 12.5 -6 9.5Z"), smile(18)];
    case "big":
      return [area(oval(0, 17, 20, 15), "light", 0.8), ink(oval(0, 10.5, 8, 5.6)), smile(20)];
    case "snout":
      return [area(oval(0, 13, 17, 12), "light"), ink(oval(-6, 13, 2.6, 4)), ink(oval(6, 13, 2.6, 4)), stroke("M-8 29C-4 33 4 33 8 29", 0.9)];
    case "wide":
      return [area(blob(0, 20, 31, 18, 0.4), "light"), ink(oval(-11, 15, 3, 4)), ink(oval(11, 15, 3, 4)), stroke("M-12 26C-6 31 6 31 12 26", 0.9)];
    default:
      return [];
  }
}

export function head(c: Critter): Shape[] {
  const { rx, ry, sq = 0.35 } = c.head ?? { rx: 50, ry: 41 };
  const e = c.eyes ?? {};
  return [
    ...ears(c.ears),
    ...(c.behind?.() ?? []),
    area(blob(0, 0, rx, ry, sq)),
    ...(c.marks?.() ?? []),
    ...cheeks(c.nose === "wide" ? 41 : 34, c.nose === "wide" ? 6 : 14),
    ...nose(c.nose),
    ...eyes(e.x, e.y, e.r),
    ...(c.whiskers ? mirror([stroke("M-42 6L-60 2M-42 12L-61 13", 0.7)]) : []),
    ...(c.ears === "flop" ? mirror([area("M-32 -36C-52 -44 -64 -24 -64 0C-64 20 -54 30 -47 22C-40 12 -42 -12 -26 -30Z", "accent")]) : []),
    ...(c.top?.() ?? []),
  ];
}

/* ---------------------------------- body ---------------------------------- */

function tail(kind: Tail): Shape[] {
  // Drawn from the origin outwards to the right and up; bodies place it.
  switch (kind) {
    case "cat":
      return [area("M-6 8C18 10 26 -4 22 -20C20 -30 24 -38 32 -38C40 -38 42 -30 40 -24C36 2 28 24 -2 24Z")];
    case "striped":
      return [area("M-6 6C22 10 30 -6 26 -26C24 -40 34 -50 44 -44C56 -36 50 -8 38 8C28 22 12 28 -4 26Z"), stroke("M26 -18C34 -14 42 -14 49 -18M27 -34C35 -30 44 -30 50 -34M22 0C28 6 34 8 40 6M8 8C12 14 14 20 14 25", 1)];
    case "fluffy":
      return [area("M-6 8C10 10 14 -6 16 -22C18 -44 44 -52 54 -36C64 -18 50 14 26 24C14 28 2 28 -6 24Z"), area("M20 -34C26 -46 46 -48 54 -36C58 -28 56 -20 53 -14C48 -20 42 -16 38 -20C32 -24 26 -18 20 -34Z", "light", 0.8)];
    case "bushy":
      return [area("M-10 10C22 16 28 -20 16 -48C6 -78 34 -104 58 -86C70 -76 66 -60 54 -60C46 -60 44 -68 48 -73C78 -50 74 26 14 30C2 30 -6 28 -10 26Z", "accent"), stroke("M30 6C44 -10 46 -32 38 -50M20 18C30 14 36 8 40 2", 0.8)];
    case "bun":
      return [area(scallop(8, 8, 13, 13, 8, 0.2))];
    case "curl":
      return [stroke("M-2 10C8 10 14 4 12 -2C10 -7 3 -5 4 1C5 9 18 10 24 2", 1)];
    case "tuft":
      return [stroke("M-2 12C20 14 24 -4 28 -18", 1), area(petal(28, -14, 22, 17, -78, 0.45, 0.2), "accent")];
    case "mane":
      return [area("M-8 2C6 -10 30 -4 32 18C34 34 26 44 34 56C16 60 6 46 8 32C9 22 2 18 -8 18Z", "accent2"), stroke("M8 6C20 10 22 24 20 38", 0.8)];
    case "stub":
      return [area(petal(-2, 10, 22, 16, -40, 0.5, 0.4))];
    default:
      return [];
  }
}

function coat(kind: Critter["coat"], cx: number, cy: number, rx: number, ry: number): Shape[] {
  switch (kind) {
    case "spots":
      return [
        [-0.55, -0.35, 0.16],
        [-0.12, -0.58, 0.13],
        [0.38, -0.42, 0.17],
        [0.62, 0.05, 0.12],
        [-0.72, 0.2, 0.12],
        [0.1, -0.12, 0.15],
        [0.42, 0.45, 0.13],
        [-0.32, 0.32, 0.14],
      ].map(([x, y, r]) => area(blob(cx + x * rx, cy + y * ry, r * rx, r * rx * 0.92, 0.2), "accent", 0.8));
    case "patches":
      return [area(blob(cx - rx * 0.42, cy - ry * 0.3, rx * 0.26, ry * 0.32, 0.2, 20), "accent", 0.8), area(blob(cx + rx * 0.42, cy + ry * 0.12, rx * 0.24, ry * 0.36, 0.2, -15), "accent", 0.8)];
    case "stripes": {
      const out: Shape[] = [];
      for (const s of [-1, 1])
        for (const [y, len] of [
          [-0.42, 0.3],
          [-0.05, 0.34],
          [0.32, 0.3],
        ]) {
          const edge = Math.sqrt(Math.max(0, 1 - y * y)) * rx * 0.985;
          const x = cx + s * edge;
          const yy = cy + y * ry;
          out.push(area(`M${x} ${yy - ry * 0.07}C${x - s * rx * len * 0.5} ${yy - ry * 0.1} ${x - s * rx * len * 0.9} ${yy - ry * 0.02} ${x - s * rx * len} ${yy + ry * 0.05}C${x - s * rx * len * 0.7} ${yy + ry * 0.1} ${x - s * rx * len * 0.3} ${yy + ry * 0.1} ${x - s * 0.6} ${yy + ry * 0.09}Z`, "accent", 0.7));
        }
      return out;
    }
    default:
      return [];
  }
}

const foot = (x: number, y: number, rx = 17, ry = 10, hoof = false): Shape[] =>
  hoof ? [area(box(x - rx * 0.8, y - ry, rx * 1.6, ry * 2, 6), "dark"), stroke(`M${x} ${y - ry}V${y + ry}`, 0.8)] : [area(oval(x, y, rx, ry), "light"), stroke(`M${x - 5} ${y - ry * 0.1}V${y + ry * 0.72}M${x + 5} ${y - ry * 0.1}V${y + ry * 0.72}`, 0.7)];

export type Held = "none" | "heart" | "flower" | "balloon" | "star" | "gift" | "cupcake";

/** Sitting up, facing front; about 130 wide and 215 tall. Origin at the head's center. */
function sit(c: Critter, held: Held): Shape[] {
  const wool = c.coat === "wool";
  const bodyG: Geo = wool ? scallop(0, 88, 40, 42, 13, 0.16) : geo("M-24 40C-44 62 -48 100 -38 122C-30 136 30 136 38 122C48 100 44 62 24 40Z");
  const arm = (s: number, up: boolean): Shape => area(up ? `M${s * 30} 62C${s * 50} 58 ${s * 66} 40 ${s * 64} 28C${s * 62} 18 ${s * 50} 18 ${s * 46} 28C${s * 42} 38 ${s * 34} 44 ${s * 26} 50Z` : `M${s * 31} 58C${s * 46} 66 ${s * 46} 92 ${s * 34} 100C${s * 24} 106 ${s * 14} 100 ${s * 18} 91C${s * 26} 84 ${s * 26} 72 ${s * 22} 62Z`);
  const item: Record<Held, Shape[]> = {
    none: [],
    heart: [area(heart(0, 92, 22), "accent2")],
    star: [area(star(0, 90, 26, 0.55), "sun")],
    flower: [area(geo("M-1.6 78H1.6V126H-1.6Z"), "stem", 0.8), ...Array.from({ length: 6 }, (_, i) => area(petal(0, 74, 20, 15, i * 60 + 30, 0.6, 0.8), "petal")), area(oval(0, 74, 7), "center")],
    gift: [area(box(-22, 74, 44, 38, 3), "accent2"), area(box(-5, 74, 10, 38), "sun"), area(petal(0, 74, 20, 12, -150, 0.6, 0.6), "sun"), area(petal(0, 74, 20, 12, -30, 0.6, 0.6), "sun"), area(oval(0, 73, 4.5), "sun")],
    cupcake: [area("M-17 92H17L12 116H-12Z", "accent2"), stroke("M-7 92L-5 116M7 92L5 116M0 92V116", 0.7), area("M-21 92C-26 80 -14 76 -13 72C-10 62 10 62 13 72C14 76 26 80 21 92Z", "blush"), area(oval(0, 62, 5.5), "accent")],
    balloon: [],
  };
  const lift = (shapes: Shape[]) => put(shapes, 0, wool ? -14 : -9);
  return [
    ...(held === "balloon" ? [stroke("M56 26C60 0 52 -30 62 -52", 0.8), area(oval(64, -84, 25, 31, 6), "accent2"), area("M59 -52L67 -52L63 -59Z", "accent2"), stroke(arc(64, -84, 16, 21, 285, 340), 0.8)] : []),
    ...lift([
    ...put(tail(c.tail), 34, 104),
    ...(c.coat === "spikes" ? [area(spikes(0, 76, 58, 56, 17), "accent")] : []),
    area(bodyG),
    ...(c.belly === false || wool ? [] : [area(oval(0, 94, 23, 31), "light", 0.8)]),
    ...(c.belly === false && !wool ? coat(c.coat, 0, 92, 40, 40) : []),
    ...foot(-25, 128, 17, 10.5, c.hoof),
    ...foot(25, 128, 17, 10.5, c.hoof),
    ...item[held],
    arm(-1, false),
    arm(1, held === "balloon"),
    ...(c.coat === "stripes" ? mirror([stroke("M-44 74C-38 78 -32 79 -26 78M-43 86C-37 89 -31 89 -25 87", 1)]).slice(0, held === "balloon" ? 1 : 2) : []),
    ]),
    ...head(c),
  ];
}

/** Standing side-on with the face to the front; about 175 wide and 150 tall. Origin at the body's center. */
function walk(c: Critter): Shape[] {
  const wool = c.coat === "wool";
  const leg = (x: number, back: boolean): Shape[] => [area(box(x - 11, 22, 22, 44, 9), back ? "light" : "main"), ...(c.hoof ? [area(box(x - 11, 54, 22, 12, 5), "dark")] : [stroke(`M${x - 3.5} 58V65M${x + 3.5} 58V65`, 0.7)])];
  const body = wool ? scallop(6, 4, 62, 39, 17, 0.13) : blob(6, 4, 66, 39, 0.4);
  return [
    ...put(tail(c.tail), 64, -14),
    ...(c.coat === "spikes" ? [area(spikes(16, -4, 80, 56, 22), "accent")] : []),
    ...leg(-20, true),
    ...leg(56, true),
    ...leg(-42, false),
    ...leg(36, false),
    area(body),
    ...coat(c.coat, 14, 0, 56, 36),
    ...put(head(c), -48, -40, 0.98),
  ];
}

/** Lying down with paws in front; about 170 wide and 125 tall. Origin at the head's center. */
function lie(c: Critter): Shape[] {
  const wool = c.coat === "wool";
  return [
    ...put(tail(c.tail), 98, 18, 0.95),
    ...(c.coat === "spikes" ? [area(spikes(46, 12, 76, 54, 21), "accent")] : []),
    area(wool ? scallop(48, 22, 62, 36, 16, 0.13) : "M-10 -10C30 -36 84 -30 104 2C116 24 114 52 96 56H-20Z"),
    ...coat(c.coat, 62, 12, 42, 30),
    area("M62 56C60 32 96 24 106 44C108 52 104 56 98 56Z"),
    area(oval(72, 55, 19, 9), "light"),
    ...put(head(c), 0, 0),
    ...[-22, 22].flatMap((x) => foot(x, 50, 17, 10, c.hoof)),
  ];
}

export function drawCritter(c: Critter, pose: Pose, held: Held = "none"): Shape[] {
  return pose === "walk" ? walk(c) : pose === "lie" ? lie(c) : sit(c, held);
}

/* --------------------------------- parts ---------------------------------- */

/** Soft hedgehog spikes: curved out to a tip, then back in. */
function spikes(cx: number, cy: number, rx: number, ry: number, n: number): Geo {
  const at = (i: number, q: number): [number, number] => {
    const a = (i * 2 * Math.PI) / n - Math.PI / 2;
    return [cx + rx * q * Math.cos(a), cy + ry * q * Math.sin(a)];
  };
  const g: Geo = [{ op: "M", p: at(0, 0.88) }];
  for (let i = 0; i < n; i++) g.push({ op: "C", p: [...at(i + 0.18, 0.98), ...at(i + 0.34, 1.04), ...at(i + 0.5, 1.12)] }, { op: "C", p: [...at(i + 0.66, 1.04), ...at(i + 0.82, 0.98), ...at(i + 1, 0.88)] });
  g.push({ op: "Z", p: [] });
  return g;
}

const mane = (tone: Tone, n = 14, r = 66): (() => Shape[]) => () => [area(scallop(0, 0, r, r * 0.9, n, 0.22), tone)];
const antlers = (): Shape[] => mirror([area("M-22 -34C-22 -46 -30 -50 -40 -54C-48 -58 -46 -66 -39 -64C-36 -63 -34 -62 -32 -61C-36 -70 -40 -78 -36 -84C-31 -88 -27 -80 -26 -74C-25 -70 -24 -67 -23 -65C-20 -72 -18 -80 -13 -79C-8 -76 -14 -64 -15 -56C-16 -48 -14 -42 -13 -36Z", "wood")]);

/* --------------------------------- roster --------------------------------- */

export const CRITTERS: Record<string, Critter> = {
  cat: { name: "Cat", ears: "point", nose: "small", tail: "cat", whiskers: true, poses: ["sit", "lie", "walk"], marks: () => [stroke("M0 -40V-26M-11 -38L-9 -28M11 -38L9 -28", 1)] },
  dog: { name: "Dog", ears: "flop", nose: "big", tail: "stub", poses: ["sit", "walk", "lie"], marks: () => [area(oval(21, -2, 14, 17, 12), "accent", 0.8)] },
  bunny: { name: "Bunny", ears: "long", nose: "small", tail: "bun", poses: ["sit", "lie"], whiskers: true, head: { rx: 46, ry: 40 } },
  bear: { name: "Bear", ears: "round", nose: "big", tail: "bun", poses: ["sit", "walk", "lie"] },
  panda: { name: "Panda", ears: "round", nose: "small", tail: "bun", poses: ["sit", "lie"], marks: () => mirror([area(oval(-21, 1, 13, 16, 28), "dark", 0.9)]) },
  fox: {
    name: "Fox",
    ears: "point",
    nose: "small",
    tail: "fluffy",
    poses: ["sit", "lie", "walk"],
    marks: () => mirror([area("M0 14C-8 -2 -30 2 -49 6C-46 26 -28 40 0 41Z", "light", 0.8)]).concat(blank("M-2 15H2V39H-2Z", "light")),
  },
  wolf: { name: "Wolf", ears: "point", nose: "big", tail: "fluffy", poses: ["sit", "walk"], marks: () => mirror([stroke("M-49 4L-40 8L-47 14L-37 17L-42 24", 0.9), stroke("M-26 -18C-22 -22 -16 -22 -13 -19", 1)]) },
  raccoon: {
    name: "Raccoon",
    ears: "tuft",
    nose: "big",
    tail: "striped",
    poses: ["sit", "lie", "walk"],
    marks: () => mirror([area("M-6 -4C-14 -20 -40 -18 -49 -2C-46 14 -30 20 -18 16C-10 12 -4 6 -6 -4Z", "dark", 0.9)]).concat(stroke("M0 -40V-20", 1)),
  },
  koala: {
    name: "Koala",
    ears: "fluff",
    nose: "none",
    tail: "none",
    poses: ["sit", "lie"],
    eyes: { x: 24, y: 0 },
    marks: () => [ink(blob(0, 8, 8.5, 13, 0.3)), blank(oval(-2.5, 1, 2.2, 3.2)), stroke("M-7 27C-3 31 3 31 7 27", 0.9)],
  },
  mouse: { name: "Mouse", ears: "none", nose: "small", tail: "curl", poses: ["sit"], whiskers: true, head: { rx: 44, ry: 38 }, behind: () => mirror([area(oval(-42, -36, 25)), area(oval(-42, -35, 16), "blush", 0.8)]) },
  pig: { name: "Pig", ears: "fold", nose: "snout", tail: "curl", poses: ["sit", "walk"], hoof: true },
  cow: { name: "Cow", ears: "leaf", nose: "wide", tail: "tuft", poses: ["walk", "sit"], hoof: true, belly: false, coat: "patches", eyes: { x: 20, y: -9 }, behind: () => mirror([area("M-20 -36C-30 -44 -34 -54 -30 -62C-22 -58 -12 -48 -10 -40Z", "light")]), marks: () => [area("M8 -40C30 -40 48 -26 48 -6C40 4 22 4 14 -8C8 -20 8 -30 8 -40Z", "accent", 0.8)] },
  sheep: { name: "Sheep", ears: "leaf", nose: "small", tail: "bun", poses: ["walk", "sit", "lie"], hoof: true, coat: "wool", head: { rx: 40, ry: 38 }, eyes: { x: 17 }, top: () => [area(scallop(0, -32, 30, 15, 9, 0.24), "white")] },
  goat: { name: "Goat", ears: "leaf", nose: "small", tail: "stub", poses: ["walk", "sit"], hoof: true, head: { rx: 42, ry: 40 }, behind: () => mirror([area("M-22 -32C-34 -50 -34 -66 -44 -74C-28 -78 -12 -58 -8 -38Z", "light"), stroke("M-31 -52L-19 -56M-34 -62L-24 -67", 0.7)]), top: () => [area("M-8 35C-6 50 -2 56 0 60C2 56 6 50 8 35Z", "light")] },
  lion: { name: "Lion", ears: "round", nose: "big", tail: "tuft", poses: ["sit", "walk", "lie"], behind: mane("accent"), head: { rx: 45, ry: 38 }, top: () => [area("M-14 -36C-10 -50 -2 -52 0 -44C4 -54 14 -48 14 -36C6 -42 -6 -42 -14 -36Z", "accent", 0.9)] },
  tiger: {
    name: "Tiger",
    ears: "round",
    nose: "big",
    tail: "striped",
    poses: ["sit", "walk", "lie"],
    coat: "stripes",
    whiskers: true,
    marks: () => [area("M-4 -41C-4 -30 -2 -24 0 -22C2 -24 4 -30 4 -41Z", "dark", 0.7), ...mirror([area("M-16 -39C-14 -30 -12 -26 -10 -25C-9 -28 -9 -34 -9 -40Z", "dark", 0.7), area("M-49 -8C-42 -8 -38 -6 -36 -3C-40 -1 -45 -1 -50 -1Z", "dark", 0.7)])],
  },
  zebra: {
    name: "Zebra",
    ears: "leaf",
    nose: "wide",
    tail: "tuft",
    poses: ["walk", "sit"],
    hoof: true,
    coat: "stripes",
    belly: false,
    eyes: { x: 20, y: -9 },
    marks: () => mirror([area("M-47 -18C-40 -20 -34 -18 -31 -14C-36 -11 -44 -10 -49 -9Z", "dark", 0.7), area("M-33 -34C-28 -32 -24 -28 -22 -24C-28 -24 -34 -26 -39 -29Z", "dark", 0.7)]),
    top: () => [area("M-9 -34C-14 -52 -6 -62 0 -66C6 -62 14 -52 9 -34C4 -30 -4 -30 -9 -34Z", "dark", 0.9)],
  },
  horse: {
    name: "Horse",
    ears: "tuft",
    nose: "wide",
    tail: "mane",
    poses: ["walk", "sit"],
    hoof: true,
    eyes: { x: 20, y: -9 },
    top: () => [area("M-2 -48C-22 -46 -22 -24 -10 -14C-6 -22 2 -22 6 -16C18 -26 16 -46 -2 -48Z", "accent")],
  },
  unicorn: {
    name: "Unicorn",
    ears: "tuft",
    nose: "small",
    tail: "mane",
    poses: ["walk", "sit", "lie"],
    hoof: true,
    behind: () => [area("M10 -44C46 -58 74 -34 68 -4C78 14 66 38 52 40C58 24 46 12 44 -2C40 -20 26 -30 10 -30Z", "accent2"), stroke("M30 -44C52 -34 58 -14 56 4M44 -8C56 4 62 18 58 32", 0.8)],
    top: () => [area("M-7 -38L0 -84L9 -38Z", "sun"), stroke("M-5 -48L7 -53M-3 -60L5 -64M-1.5 -71L3 -73", 0.8), area("M-26 -34C-30 -48 -10 -52 -2 -42C6 -52 28 -46 24 -32C20 -22 10 -20 6 -28C0 -18 -20 -18 -26 -34Z", "accent2")],
  },
  elephant: {
    name: "Elephant",
    ears: "elephant",
    nose: "none",
    tail: "tuft",
    poses: ["sit", "walk"],
    head: { rx: 43, ry: 40 },
    eyes: { x: 22, y: -4 },
    marks: () => [area("M-12 2C-15 26 -16 44 -4 56C6 64 20 58 20 47C20 40 10 38 9 45C2 42 11 22 12 2C6 -4 -6 -4 -12 2Z"), stroke("M-12 16C-6 19 4 19 10.5 16M-12.5 28C-7 31 1 31 7 28M-10 40C-6 42 0 42 5 39", 0.7)],
  },
  hippo: { name: "Hippo", ears: "round", nose: "wide", tail: "stub", poses: ["sit", "walk"], eyes: { x: 18, y: -13 }, head: { rx: 47, ry: 41 }, top: () => [area(box(-12, 34, 9, 8, 2), "white", 0.8), area(box(3, 34, 9, 8, 2), "white", 0.8)] },
  monkey: {
    name: "Monkey",
    ears: "side",
    nose: "none",
    tail: "cat",
    poses: ["sit", "lie"],
    head: { rx: 46, ry: 41 },
    marks: () => [area("M0 -14C-8 -28 -38 -24 -36 -2C-46 8 -40 36 0 36C40 36 46 8 36 -2C38 -24 8 -28 0 -14Z", "light", 0.9), ink(oval(-3.5, 12, 1.6, 2)), ink(oval(3.5, 12, 1.6, 2)), stroke("M-15 20C-8 29 8 29 15 20", 0.9)],
    top: () => [area("M-10 -38C-8 -50 0 -52 2 -45C6 -52 14 -46 10 -38C4 -42 -4 -42 -10 -38Z")],
  },
  giraffe: {
    name: "Giraffe",
    ears: "leaf",
    nose: "wide",
    tail: "tuft",
    poses: ["sit"],
    hoof: true,
    coat: "spots",
    belly: false,
    head: { rx: 40, ry: 42 },
    eyes: { x: 20, y: -9 },
    behind: () => mirror([area(box(-19, -62, 8, 28, 3)), area(oval(-15, -65, 8), "dark")]),
    marks: () => [area(blob(-22, -26, 7, 6, 0.2), "accent", 0.7), area(blob(18, -29, 8, 6, 0.2), "accent", 0.7), area(blob(0, -20, 5, 5, 0.2), "accent", 0.7)],
  },
  deer: { name: "Deer", ears: "leaf", nose: "small", tail: "stub", poses: ["sit", "walk", "lie"], hoof: true, behind: antlers, head: { rx: 44, ry: 39 }, marks: () => mirror([area(oval(-15, -26, 3.2), "white", 0.7), area(oval(-26, -20, 2.6), "white", 0.7)]).concat(area(oval(0, -30, 3.2), "white", 0.7)) },
  hedgehog: { name: "Hedgehog", ears: "round", nose: "small", tail: "none", poses: ["sit", "walk", "lie"], coat: "spikes", behind: () => [area(spikes(0, -7, 60, 52, 17), "accent")], head: { rx: 42, ry: 35 } },
  squirrel: { name: "Squirrel", ears: "tuft", nose: "small", tail: "bushy", poses: ["sit"], head: { rx: 45, ry: 39 } },
  frog: {
    name: "Frog",
    ears: "none",
    nose: "none",
    tail: "none",
    poses: ["sit", "lie"],
    eyes: { x: 27, y: -36, r: 7.5 },
    behind: () => mirror([area(oval(-27, -34, 17))]),
    marks: () => [...mirror([area(oval(-27, -36, 13), "white", 0.8)]), stroke("M-26 8C-16 24 16 24 26 8", 1), ink(oval(-4, -6, 1.6, 2.2)), ink(oval(4, -6, 1.6, 2.2))],
  },
  sloth: {
    name: "Sloth",
    ears: "none",
    nose: "none",
    tail: "none",
    poses: ["sit", "lie"],
    marks: () => [area(blob(0, 2, 40, 31, 0.3), "light", 0.9), ...mirror([area("M-6 -2C-12 -12 -28 -8 -40 6C-34 14 -20 12 -10 8Z", "dark", 0.8)]), ink(oval(0, 11, 7, 5)), stroke("M-10 19C-5 25 5 25 10 19", 0.9)],
  },
  hamster: { name: "Hamster", ears: "round", nose: "small", tail: "none", poses: ["sit", "lie"], whiskers: true, head: { rx: 53, ry: 41, sq: 0.45 }, marks: () => mirror([area(oval(-30, 16, 20, 17), "light", 0.8)]) },
  otter: { name: "Otter", ears: "none", nose: "big", tail: "stub", poses: ["sit", "lie"], whiskers: true, behind: () => mirror([area(oval(-41, -24, 9))]), head: { rx: 49, ry: 38 } },
};

/* Breeds, so a whole book of cats or dogs isn't the same face on every page. */
CRITTERS["cat-patch"] = { ...CRITTERS.cat, name: "Patch cat", coat: "patches", marks: () => [area("M4 -41C30 -41 48 -28 49 -8C42 6 20 8 10 -4C2 -14 2 -30 4 -41Z", "accent", 0.8)] };
CRITTERS["cat-siamese"] = { ...CRITTERS.cat, name: "Siamese cat", marks: () => [area("M0 -26C12 -10 38 -14 40 6C40 26 20 36 0 36C-20 36 -40 26 -40 6C-38 -14 -12 -10 0 -26Z", "dark", 0.8)] };
CRITTERS["cat-fluffy"] = { ...CRITTERS.cat, name: "Fluffy cat", tail: "fluffy", behind: () => [area(scallop(0, 5, 56, 42, 13, 0.2), "light")], marks: () => [stroke("M0 -40V-28", 1)] };
CRITTERS["cat-tuxedo"] = { ...CRITTERS.cat, name: "Tuxedo cat", marks: () => [area("M0 -22C6 -8 28 2 30 18C30 32 16 40 0 40C-16 40 -30 32 -30 18C-28 2 -6 -8 0 -22Z", "white", 0.8)] };
CRITTERS["dog-shiba"] = { ...CRITTERS.fox, name: "Shiba", tail: "bun", nose: "big", ears: "tuft", poses: ["sit", "walk", "lie"], marks: () => [area("M0 -4C-10 -10 -36 -4 -48 8C-44 30 -24 41 0 41C24 41 44 30 48 8C36 -4 10 -10 0 -4Z", "light", 0.8), ...mirror([area(oval(-20, -20, 5, 3.4), "light", 0.7)])] };
CRITTERS["dog-poodle"] = { ...CRITTERS.dog, name: "Poodle", ears: "none", coat: "wool", tail: "bun", marks: () => [], top: () => [...mirror([area(scallop(-48, 4, 16, 24, 9, 0.24), "accent")]), area(scallop(0, -38, 28, 18, 9, 0.24), "accent")] };
CRITTERS["dog-dalmatian"] = { ...CRITTERS.dog, name: "Dalmatian", coat: "spots", belly: false, marks: () => [area(blob(-26, -22, 7, 6, 0.2), "dark", 0.7), area(blob(30, -16, 6, 7, 0.2), "dark", 0.7), area(blob(6, -30, 6, 5, 0.2), "dark", 0.7)] };
CRITTERS["dog-pug"] = { ...CRITTERS.dog, name: "Pug", ears: "fold", tail: "curl", marks: () => [area(blob(0, 14, 29, 21, 0.4), "dark", 0.8), stroke("M-12 -26C-6 -30 6 -30 12 -26M-9 -18C-4 -21 4 -21 9 -18", 0.8)] };
CRITTERS["dog-corgi"] = { ...CRITTERS.dog, name: "Corgi", ears: "point", tail: "bun", marks: () => [area("M-7 -41C-7 -22 -16 -6 -26 8C-28 28 -16 41 0 41C16 41 28 28 26 8C16 -6 7 -22 7 -41Z", "white", 0.8)] };

/* ------------------------------- birds ------------------------------------ */

const birdFeet = (x: number, y: number): Shape[] => [area(`M${x - 11} ${y + 9}C${x - 11} ${y + 2} ${x - 4} ${y - 4} ${x} ${y - 4}C${x + 4} ${y - 4} ${x + 11} ${y + 2} ${x + 11} ${y + 9}C${x + 8} ${y + 11} ${x + 5} ${y + 6} ${x + 4} ${y + 9}C${x + 3} ${y + 11} ${x - 3} ${y + 11} ${x - 4} ${y + 9}C${x - 5} ${y + 6} ${x - 8} ${y + 11} ${x - 11} ${y + 9}Z`, "sun")];
const beak = (y: number, w = 9, h = 8): Shape[] => [area(`M${-w} ${y}C${-w / 2} ${y - h * 0.7} ${w / 2} ${y - h * 0.7} ${w} ${y}C${w / 2} ${y + h * 0.4} ${w * 0.3} ${y + h} 0 ${y + h}C${-w * 0.3} ${y + h} ${-w / 2} ${y + h * 0.4} ${-w} ${y}Z`, "sun"), stroke(`M${-w} ${y}C${-w / 2} ${y + 2} ${w / 2} ${y + 2} ${w} ${y}`, 0.7)];

export function owl(): Shape[] {
  const feathers: Shape[] = [];
  for (let r = 0; r < 4; r++) for (let k = 0; k < 4 - (r % 2); k++) feathers.push(stroke(arc(-21 + k * 14 + (r % 2 ? 7 : 0), 58 + r * 13, 7, 8, 10, 170), 0.8));
  return [
    ...mirror([area("M-44 -30C-52 -52 -54 -62 -50 -70C-36 -66 -20 -54 -12 -46Z")]),
    ...mirror([...birdFeet(-17, 118)]),
    area(blob(0, 34, 58, 84, 0.42)),
    area(blob(0, 74, 33, 40, 0.3), "light", 0.8),
    ...feathers,
    ...mirror([area("M-54 20C-74 44 -72 86 -50 98C-40 84 -36 50 -42 24Z", "accent"), stroke("M-62 60C-56 66 -50 66 -44 62M-59 76C-54 81 -49 81 -44 78", 0.8)]),
    ...mirror([area(scallop(-23, 0, 23, 23, 12, 0.14), "light"), area(oval(-23, 0, 15), "white"), ink(oval(-20, 1, 8.5, 9.5)), blank(oval(-17.5, -3, 3))]),
    ...beak(16, 8, 14),
  ];
}

export function penguin(): Shape[] {
  return [
    ...mirror(birdFeet(-19, 114)),
    ...mirror([area("M-48 28C-72 46 -76 72 -66 82C-56 80 -46 66 -44 54Z")]),
    area(blob(0, 30, 54, 84, 0.42)),
    area("M0 -22C-14 -44 -46 -30 -42 0C-46 22 -44 64 -38 84C-28 106 28 106 38 84C44 64 46 22 42 0C46 -30 14 -44 0 -22Z", "white"),
    ...eyes(20, 0, 6.4),
    ...cheeks(31, 13),
    ...beak(12, 9, 9),
  ];
}

export function chick(): Shape[] {
  return [
    area("M-3 -48C-14 -62 -10 -70 -6 -68C-2 -66 0 -58 0 -54C2 -62 8 -70 13 -66C16 -60 6 -52 3 -48Z"),
    ...mirror(birdFeet(-17, 86)),
    area(blob(0, 18, 56, 66, 0.3)),
    ...mirror([area("M-52 16C-76 18 -78 40 -68 50C-58 52 -48 44 -46 34Z")]),
    ...eyes(20, -4, 6.4),
    ...cheeks(33, 10),
    ...beak(7, 9, 9),
  ];
}

export function duck(): Shape[] {
  return [
    area("M28 -8C20 10 26 22 14 30C-10 40 -40 34 -62 12C-72 2 -86 2 -84 14C-82 60 -56 84 -8 84H18C58 84 78 56 72 26C70 10 70 4 72 -10Z"),
    area("M-44 40C-30 30 2 32 16 46C8 68 -28 74 -46 60C-38 58 -38 53 -46 53C-52 49 -51 44 -44 40Z", "light"),
    stroke("M-26 52C-18 58 -8 58 0 52", 0.8),
    area(blob(46, -22, 37, 35, 0.3)),
    area("M36 -53C28 -66 38 -72 43 -64C48 -74 62 -68 54 -55Z"),
    area("M72 -24C82 -34 102 -28 105 -19C104 -9 86 -5 73 -11Z", "sun"),
    stroke("M75 -17C86 -15 95 -15 104 -18", 0.7),
    ink(oval(56, -27, 5.6, 6.8)),
    blank(oval(57.6, -30, 2)),
    area(oval(43, -11, 7, 4.6), "blush", 0.65),
  ];
}

export function flamingo(): Shape[] {
  return [
    area(box(-7, 60, 6, 76, 2), "accent"),
    area("M10 60L30 92L6 112L2 108L20 92L4 62Z", "accent"),
    area("M-20 138C-14 130 0 130 6 138Z", "accent"),
    area("M-44 20C-68 -2 -60 -74 -32 -86C-12 -92 6 -78 0 -60C-6 -66 -22 -66 -30 -50C-38 -34 -30 -6 -14 2C10 -6 48 4 66 34C48 70 -20 78 -40 48C-46 38 -46 30 -44 20Z"),
    area("M-14 20C4 6 48 14 74 36C52 58 6 64 -10 46C-18 38 -20 28 -14 20Z", "accent2"),
    stroke("M6 34C18 40 32 42 46 38M10 46C20 50 28 50 36 48", 0.8),
    area("M-1 -78C14 -76 18 -62 12 -46C6 -44 0 -52 -2 -60Z", "light"),
    ink("M9 -56C15 -56 16 -50 12 -46C6 -44 5 -50 9 -56Z"),
    ink(oval(-17, -72, 4.4, 5.4)),
    blank(oval(-16, -74, 1.6)),
  ];
}

export function parrot(): Shape[] {
  return [
    area("M14 66C24 96 30 120 24 140C12 136 -2 110 -6 76Z", "accent2"),
    area("M4 70C8 98 6 118 -2 132C-12 122 -18 100 -16 74Z", "accent"),
    area("M-34 -6C-40 -58 34 -68 40 -10C52 34 40 84 4 88C-34 84 -40 36 -34 -6Z"),
    area("M10 14C38 12 50 34 42 66C34 82 20 86 12 80C2 60 0 30 10 14Z", "accent"),
    stroke("M18 34C26 38 34 38 41 34M17 50C24 54 34 54 41 50M17 65C24 69 32 69 37 66", 0.8),
    area("M-28 -26C-26 -46 2 -46 4 -24C4 -6 -24 -4 -28 -26Z", "light"),
    ink(oval(-9, -26, 5.4, 6.4)),
    blank(oval(-7.4, -29, 2)),
    area("M-30 -32C-52 -32 -58 -12 -48 2C-44 -6 -36 -8 -28 -10Z", "sun"),
    stroke("M-49 -14C-42 -18 -36 -18 -30 -16", 0.7),
    area("M-14 -52C-20 -70 -6 -72 -4 -60C0 -74 14 -70 10 -58C20 -66 28 -56 18 -46Z", "accent2"),
  ];
}

export function toucan(): Shape[] {
  return [
    area("M10 66C16 92 16 112 8 126C-6 118 -16 96 -16 70Z", "dark"),
    area("M-32 -10C-38 -58 32 -66 38 -12C50 32 40 80 6 86C-30 82 -38 34 -32 -10Z"),
    area("M-30 -20C-22 -44 14 -42 18 -14C20 14 -8 26 -30 18Z", "white"),
    area("M12 22C38 20 48 42 40 68C30 82 18 80 12 74C4 58 4 36 12 22Z", "accent"),
    stroke("M18 42C26 46 34 46 40 42M17 57C24 61 32 61 38 57", 0.8),
    area("M-24 -30C-60 -50 -102 -32 -100 4C-98 18 -88 20 -86 12C-82 -2 -56 4 -26 -4Z", "sun"),
    stroke("M-26 -16C-54 -24 -84 -18 -95 4M-58 -39C-62 -30 -62 -20 -58 -14", 0.8),
    area(oval(-6, -20, 10.5), "accent2", 0.8),
    ink(oval(-7, -20, 5.2, 6.2)),
    blank(oval(-5.4, -23, 2)),
  ];
}

export const BIRDS: Record<string, { name: string; draw: () => Shape[] }> = {
  owl: { name: "Owl", draw: owl },
  penguin: { name: "Penguin", draw: penguin },
  chick: { name: "Chick", draw: chick },
  duck: { name: "Duck", draw: duck },
  flamingo: { name: "Flamingo", draw: flamingo },
  parrot: { name: "Parrot", draw: parrot },
  toucan: { name: "Toucan", draw: toucan },
};

/* ----------------------------- accessories -------------------------------- */

export type Wear = "none" | "bow" | "partyhat" | "flowers" | "scarf" | "crown" | "beanie" | "santa" | "witch" | "bandana";

/** Something worn on a head drawn around (0, 0). Hats sit between the ears. */
export function wear(kind: Wear, rng: Rng): Shape[] {
  switch (kind) {
    case "bow":
      return put([area("M0 0C-8 -14 -26 -14 -26 0C-26 14 -8 14 0 0Z", "accent2"), area("M0 0C8 -14 26 -14 26 0C26 14 8 14 0 0Z", "accent2"), stroke("M-8 0L-18 -3M8 0L18 -3", 0.7), area(oval(0, 0, 6, 7), "accent2")], rng() < 0.5 ? -24 : 24, -40, 0.95, rng() < 0.5 ? -12 : 12);
    case "partyhat":
      return [area("M-22 -37C-10 -32 10 -32 22 -37L0 -88Z", "accent2"), stroke("M-17 -47C-6 -42 6 -42 17 -47M-11 -61C-4 -58 4 -58 11 -61M-6 -74C-2 -72 2 -72 6 -74", 0.9), area(scallop(0, -89, 8, 8, 7, 0.25), "sun")];
    case "flowers":
      return [-30, -15.5, 0, 15.5, 30].flatMap((x, i) => {
        const y = -42 + (x * x) / 110;
        const s = i % 2 ? 0.8 : 1;
        return [...Array.from({ length: 5 }, (_, k) => area(petal(x, y, 11 * s, 9 * s, k * 72 - 90, 0.62, 0.9), i % 2 ? "petal2" : "petal", 0.85)), area(oval(x, y, 3.6 * s), "center", 0.85)];
      });
    case "scarf":
      return [area("M16 44C22 56 26 70 24 84L38 82C40 66 36 52 30 42Z", "accent2"), stroke("M27 74L37 72M26 66L36 64", 0.7), area("M-36 30C-20 46 20 46 36 30C42 36 42 44 38 48C20 60 -20 60 -38 48C-42 44 -42 36 -36 30Z", "accent2"), stroke("M-24 43L-26 54M-10 46.5L-11 57M6 47L6 57.4", 0.7)];
    case "crown":
      return [area("M-24 -34L-28 -62L-13 -48L0 -68L13 -48L28 -62L24 -34C10 -38 -10 -38 -24 -34Z", "sun"), area(oval(0, -45, 4), "accent2", 0.8), area(oval(-15, -43, 3), "accent", 0.8), area(oval(15, -43, 3), "accent", 0.8)];
    case "beanie":
      return [area("M-34 -30C-34 -66 34 -66 34 -30Z", "accent2"), stroke("M-12 -56C-16 -48 -17 -40 -17 -34M12 -56C16 -48 17 -40 17 -34M0 -57V-34", 0.8), area(box(-39, -37, 78, 14, 7), "light"), area(scallop(0, -63, 10, 10, 8, 0.25), "light")];
    case "santa":
      return [area("M-33 -30C-32 -60 -4 -78 24 -66C38 -60 44 -48 47 -36C38 -44 34 -46 28 -46C32 -40 33 -36 33 -30Z", "accent2"), area(scallop(48, -31, 9, 9, 8, 0.22), "white"), area(box(-39, -37, 78, 15, 7.5), "white")];
    case "witch":
      return [area("M-26 -36C-16 -56 -8 -80 -2 -94C4 -92 16 -84 26 -86C14 -78 18 -54 26 -36Z", "dark"), area(box(-25, -47, 50, 10, 1), "accent2"), area(box(-7, -49, 14, 14, 2), "sun"), area(oval(0, -34, 48, 8), "dark")];
    case "bandana":
      return [area("M-34 34C-14 46 14 46 34 34C30 50 14 68 0 74C-14 68 -30 50 -34 34Z", "accent2"), area(oval(0, 57, 3.4), "white", 0.7), area(oval(-13, 50, 3), "white", 0.7), area(oval(13, 50, 3), "white", 0.7)];
    default:
      return [];
  }
}

/** Where a pose puts the head, so worn things land on it. */
export const HEAD_AT: Record<Pose, { x: number; y: number; s: number }> = { sit: { x: 0, y: 0, s: 1 }, walk: { x: -48, y: -40, s: 0.98 }, lie: { x: 0, y: 0, s: 1 } };
