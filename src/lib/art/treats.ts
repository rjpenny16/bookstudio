import { CRITTERS, drawCritter, eyes, wear } from "./critters";
import { createRng } from "@/lib/generators/rng";
import { face, THINGS, type Thing } from "./things";
import type { Pt } from "./path";
import { arc, area, blank, blob, box, heart, ink, open, oval, petal, poly, put, scallop, softStar, star, stroke, wave, type Shape } from "./shapes";

/** More subjects, so the best-selling themes have enough of their own: vehicles, space, food, and every season. */

const mirror = (shapes: Shape[]): Shape[] => [...shapes, ...put(shapes, 0, 0, -1)];
const wheel = (x: number, y: number, r = 19): Shape[] => [area(oval(x, y, r), "dark"), area(oval(x, y, r * 0.52), "metal", 0.9), area(oval(x, y, r * 0.16), "metal", 0.7)];

/* -------------------------------- vehicles -------------------------------- */

const raceCar = (): Shape[] => [
  area(box(76, -34, 12, 34, 2), "dark"),
  area(box(62, -42, 42, 12, 4), "accent"),
  area("M-112 22C-112 8 -92 2 -60 -2L-22 -8C-16 -30 22 -34 34 -10L88 -6C98 -2 100 10 98 24H-104C-110 24 -112 24 -112 22Z"),
  area("M-14 -9C-8 -24 16 -26 26 -10Z", "glass", 0.9),
  area(oval(6, -26, 13), "accent2"),
  area("M-7 -28C-6 -20 -2 -18 6 -18L-1 -36C-5 -34 -7 -32 -7 -28Z", "glass", 0.8),
  stroke("M-96 12C-60 4 60 4 96 10", 0.8),
  area(oval(32, 8, 13), "white", 0.9),
  stroke("M28 2L33 -1V16M28 16H38", 1),
  area(box(-116, 20, 42, 8, 3), "accent"),
  ...wheel(-56, 26, 22),
  ...wheel(66, 24, 25),
];
const policeCar = (): Shape[] => [
  area(box(-20, -66, 40, 12, 5), "accent"),
  area("M-20 -54V-61C-20 -65 -18 -66 -15 -66H0V-54Z", "water"),
  ...THINGS.car.draw().slice(0, 4),
  area("M-34 -9H34L30 39H-30Z", "white", 0.9),
  ...THINGS.car.draw().slice(4, 5),
  area(star(-17, 16, 12, 0.5), "sun", 0.8),
  stroke("M0 -10V38", 0.8),
  area(box(12, 0, 14, 5, 2.5), "metal", 0.8),
  ...wheel(-52, 40, 21),
  ...wheel(52, 40, 21),
];
const garbageTruck = (): Shape[] => [
  area("M-104 26V-30C-104 -58 -92 -70 -70 -70H20V26Z", "leaf"),
  area("M-104 -30C-104 -58 -92 -70 -70 -70H-60L-72 26H-104Z", "accent"),
  stroke("M-44 -70V26M-20 -70V26M4 -70V26", 0.8),
  area("M-26 -34L-14 -34L-20 -44ZM-34 -14L-28 -25L-22 -14ZM-6 -14L-12 -25L-18 -14Z", "white", 0.8),
  area("M26 26V-46H62C76 -46 84 -36 90 -16L102 -10C106 -8 108 -4 108 2V26Z"),
  area("M38 -36H60C68 -36 74 -30 78 -14H38Z", "glass", 0.9),
  area(box(96, 4, 12, 10, 4), "sun", 0.8),
  area(box(-108, 24, 218, 13, 4), "metal"),
  ...wheel(-68, 42),
  ...wheel(-22, 42),
  ...wheel(76, 42),
];
const cementMixer = (): Shape[] => [
  area("M-96 -34C-104 -26 -110 -12 -108 0L-92 -4L-86 -26Z", "metal"),
  area("M-88 -44C-70 -74 -10 -86 14 -58C30 -38 30 -8 10 8C-20 26 -76 6 -90 -16Z"),
  stroke("M-62 -64C-46 -40 -46 -14 -58 6M-34 -74C-12 -46 -12 -8 -30 14M-6 -71C14 -48 14 -14 0 12", 1),
  area("M-84 24L-72 -4H-60L-64 24ZM2 24L-2 4H12L16 24Z", "metal"),
  area("M26 24V-46H62C76 -46 84 -36 90 -16L102 -10C106 -8 108 -4 108 2V24Z", "sun"),
  area("M38 -36H60C68 -36 74 -30 78 -14H38Z", "glass", 0.9),
  area(box(-108, 22, 218, 14, 4), "metal"),
  ...wheel(-68, 42),
  ...wheel(-22, 42),
  ...wheel(76, 42),
];
const monsterTruck = (): Shape[] => [
  stroke("M-54 6L-44 34M54 6L44 34M-54 6L-70 34M54 6L70 34", 1.4),
  area("M-14 -28V-62H26C40 -62 48 -50 54 -28Z"),
  area("M-4 -34V-52H22C32 -52 38 -46 42 -34Z", "glass", 0.9),
  area("M-100 10V-24C-100 -30 -96 -32 -90 -32H82C96 -30 102 -18 102 -4V10Z"),
  area("M96 4C78 -2 68 -14 40 -10C52 -4 40 -2 24 -8C30 2 14 2 -2 -6C4 6 -12 6 -24 0C-20 8 -30 10 -36 10H96Z", "sun", 0.9),
  area(box(92, -22, 11, 11, 4), "white", 0.8),
  area(box(-108, -6, 12, 14, 3), "metal"),
  area(box(98, 0, 12, 12, 3), "metal"),
  ...[-58, 58].flatMap((x) => [area(scallop(x, 44, 36, 36, 16, 0.14), "dark"), area(oval(x, 44, 21), "metal"), area(softStar(x, 44, 13), "sun", 0.9)]),
];
const submarine = (): Shape[] => [
  area(box(-6, -86, 9, 36, 2), "metal"),
  area("M-6 -90H-26V-78H3V-86C3 -89 1 -90 -2 -90Z", "metal"),
  area("M-34 -34L-28 -60H30L38 -34Z", "accent"),
  area("M78 -14L104 -38V42L78 18Z", "accent"),
  area(blob(0, 2, 90, 42, 0.35), "sun"),
  area("M-88 -10C-84 -32 -66 -40 -48 -40V44C-70 44 -86 30 -89 10Z", "light", 0.9),
  ...[-20, 16, 52].flatMap((x) => [area(oval(x, -2, 14.5), "metal"), area(oval(x, -2, 9), "glass", 0.9)]),
  stroke("M-40 26H70", 0.8),
  ...eyes(9, 0, 5).map((s) => put([s], -68, -4)[0]),
  stroke("M-74 10C-71 14 -65 14 -62 10", 0.9),
];
const scooter = (): Shape[] => [
  area("M-46 34C-58 10 -58 -36 -64 -62H-52C-44 -40 -40 -4 -26 20H12C16 -8 44 -18 72 -10C92 -4 98 14 94 34H46C36 34 -26 42 -46 34Z"),
  area("M12 -20C12 -32 24 -36 44 -34L78 -28C86 -26 86 -14 78 -14L20 -12C14 -12 12 -14 12 -20Z", "dark"),
  stroke("M-58 -62L-40 -72M-58 -62L-72 -58", 1.4),
  area(oval(-64, -44, 9), "sun"),
  area("M-84 34C-84 8 -44 4 -36 26L-44 34Z", "accent"),
  area(oval(-74, -84, 11, 9), "metal"),
  stroke("M-66 -64L-72 -76", 1),
  ...wheel(-62, 38, 21),
  ...wheel(68, 38, 21),
  area(heart(64, 4, 10), "blush", 0.9),
];
const bicycle = (): Shape[] => [
  ...[-56, 56].flatMap((x) => [area(oval(x, 30, 40), "dark"), area(oval(x, 30, 33), "white", 0.9), ...Array.from({ length: 8 }, (_, i) => stroke(open([[x, 30], [x + 33 * Math.cos((i * Math.PI) / 4), 30 + 33 * Math.sin((i * Math.PI) / 4)]] as Pt[]), 0.55)), area(oval(x, 30, 5), "metal")]),
  ...(
    [
      [-56, 30, -34, -30],
      [-4, 30, -32, -22],
      [-32, -22, 28, -26],
      [56, 30, 28, -28],
      [-4, 30, 28, -34],
      [-4, 30, 56, 30],
    ] as const
  ).map(([x0, y0, x1, y1]) => {
    const l = Math.hypot(x1 - x0, y1 - y0);
    const nx = ((y1 - y0) / l) * 3.6;
    const ny = (-(x1 - x0) / l) * 3.6;
    return area(poly([[x0 + nx, y0 + ny], [x1 + nx, y1 + ny], [x1 - nx, y1 - ny], [x0 - nx, y0 - ny]] as Pt[]), "accent");
  }),
  area(oval(-4, 30, 9), "metal"),
  stroke("M-4 30L6 46M0 47H14", 1.4),
  stroke("M-32 -34L-36 -52C-44 -58 -56 -54 -58 -46", 1.6),
  area("M14 -38C16 -46 34 -48 44 -44C50 -40 48 -34 40 -34Z", "dark"),
  area(box(-84, -44, 34, 26, 5), "wood"),
  stroke("M-84 -35H-50M-84 -27H-50M-72 -44V-18M-61 -44V-18", 0.6),
  ...[-80, -67, -54].flatMap((x, i) => [area(scallop(x, -52 - (i % 2) * 5, 7, 7, 5, 0.3), "petal", 0.8), area(oval(x, -52 - (i % 2) * 5, 3), "center", 0.7)]),
];

/* ---------------------------------- space ---------------------------------- */

const robot = (): Shape[] => [
  stroke("M0 -72V-90", 1.1),
  area(oval(0, -94, 7), "accent"),
  ...mirror([area(box(-60, -50, 12, 24, 4), "metal"), area("M-44 2C-64 4 -76 18 -74 36H-62C-64 24 -56 16 -44 14Z"), area("M-78 34H-58C-54 44 -58 54 -62 56L-64 46H-72L-74 56C-80 52 -82 42 -78 34Z", "metal"), area(box(-32, 62, 18, 24, 3), "metal"), area(box(-42, 82, 32, 14, 6), "accent")]),
  area(box(-48, -72, 96, 66, 16)),
  area(box(-37, -60, 74, 42, 11), "glass"),
  ...put(face(0, -4, 1.1), 0, -38),
  area(box(-13, -8, 26, 10, 2), "metal"),
  area(box(-46, 0, 92, 66, 12)),
  area(box(-32, 12, 64, 26, 5), "light", 0.9),
  stroke("M-26 26H-16L-10 18L-2 32L4 24H8", 0.8),
  area(oval(20, 25, 6), "accent", 0.8),
  area(oval(-20, 52, 5), "sun", 0.8),
  area(oval(0, 52, 5), "accent2", 0.8),
  area(oval(20, 52, 5), "accent", 0.8),
];
const moon = (): Shape[] => [
  area("M24 -88C-34 -92 -84 -48 -84 6C-84 60 -38 96 18 90C44 87 66 74 78 56C38 62 2 40 -2 -2C-6 -40 6 -70 24 -88Z", "sun"),
  area(oval(-56, -22, 8, 9), "light", 0.8),
  area(oval(-30, 66, 9, 8), "light", 0.8),
  area(oval(-22, -62, 6, 6), "light", 0.8),
  ...face(-38, 14, 1.05),
  area(softStar(50, -30, 20), "sun"),
  area(softStar(22, -4, 9), "sun", 0.9),
  area(softStar(72, 10, 10), "sun", 0.9),
];
const sunFace = (): Shape[] => [...Array.from({ length: 12 }, (_, i) => area(petal(0, 0, i % 2 ? 84 : 96, 27, i * 30, 0.72, 0.15), i % 2 ? "sun" : "accent")), area(oval(0, 0, 56), "sun"), ...face(0, -2, 1.5)];
const alien = (): Shape[] => [
  ...mirror([stroke("M-18 -74C-22 -90 -32 -96 -38 -98", 1.1), area(oval(-41, -99, 7), "accent"), area("M-22 30C-46 34 -56 52 -50 60C-44 64 -36 52 -24 50Z", "leaf"), area(oval(-15, 90, 17, 9), "leaf")]),
  area("M-26 20C-34 50 -34 78 -24 88H24C34 78 34 50 26 20Z", "leaf"),
  area(oval(0, 58, 15, 18), "light", 0.8),
  area("M-62 -34C-62 -92 62 -92 62 -34C62 4 30 32 0 32C-30 32 -62 4 -62 -34Z", "leaf"),
  area(oval(0, -46, 21, 22), "white"),
  ink(oval(1, -44, 11, 12)),
  blank(oval(5, -50, 4)),
  ...mirror([area(oval(-40, -26, 10, 12), "white", 0.9), ink(oval(-38, -25, 5.4, 6.6)), blank(oval(-36.4, -28, 2)), area(oval(-34, -4, 7, 4.4), "blush", 0.65)]),
  stroke("M-16 2C-8 14 8 14 16 2", 1),
];
const spaceCat = (key: string) => (): Shape[] => {
  const c = CRITTERS[key];
  const body = drawCritter({ ...c, belly: false }, "sit").slice(0, -1);
  return [...body, area(box(-15, 66, 30, 22, 5), "light", 0.9), area(oval(-6, 73, 3.4), "accent", 0.8), area(oval(5, 73, 3.4), "sun", 0.8), stroke("M-9 82H9", 0.8), stroke(oval(0, -10, 72, 66), 1), stroke(arc(0, -10, 61, 55, 200, 238), 1)];
};
const satellite = (): Shape[] => [
  ...mirror([area(box(-108, -20, 62, 40, 3), "water"), stroke("M-88 -20V20M-67 -20V20M-108 0H-46", 0.8), area(box(-46, -5, 20, 10, 2), "metal")]),
  area(box(-28, -34, 56, 72, 8), "metal"),
  stroke("M0 -34V-52", 1),
  area("M-34 -74C-30 -50 30 -50 34 -74Z", "light"),
  stroke("M0 -66V-86", 1),
  area(oval(0, -90, 5), "accent"),
  ...face(0, 0, 0.95),
  area(box(-16, 38, 32, 10, 3), "accent"),
];

/* ----------------------------------- food ---------------------------------- */

const burger = (): Shape[] => [
  area("M-76 44H76C76 72 60 80 42 80H-42C-60 80 -76 72 -76 44Z", "wood"),
  area(box(-84, 22, 168, 28, 13), "dark"),
  area("M-82 10H82L58 24L40 36L22 24H-82Z", "sun"),
  area([...wave(-88, 88, 6, 22, 7), { op: "L", p: [88, -8] }, { op: "L", p: [-88, -8] }, { op: "Z", p: [] }], "leaf"),
  area(box(-80, -14, 160, 15, 7), "accent"),
  area("M-80 -14C-82 -92 82 -92 80 -14Z", "wood"),
  ...[
    [-44, -46, 20],
    [-22, -62, -10],
    [6, -66, 15],
    [32, -58, -20],
    [52, -40, 30],
  ].map(([x, y, r]) => area(put([area(petal(-6, 0, 12, 7, 0, 0.5, 0.6))], x, y, 1, r)[0].g, "light", 0.7)),
  ...face(0, -32, 1.05),
];
const fries = (): Shape[] => [
  ...[
    [-40, -60, -12],
    [-26, -82, -6],
    [-9, -66, -3],
    [8, -88, 2],
    [24, -70, 6],
    [38, -80, 11],
  ].map(([x, y, r]) => area(put([area(box(-7, 0, 14, 110, 2))], x, y, 1, r)[0].g, "sun")),
  area("M-56 -16C-30 6 30 6 56 -16L42 84C40 90 -40 90 -42 84Z", "accent"),
  ...face(0, 34, 1.15),
];
const avocado = (): Shape[] => [
  area("M0 -92C30 -92 36 -54 50 -22C76 34 52 88 0 88C-52 88 -76 34 -50 -22C-36 -54 -30 -92 0 -92Z", "leaf"),
  area("M0 -76C22 -76 26 -44 38 -16C60 32 42 74 0 74C-42 74 -60 32 -38 -16C-26 -44 -22 -76 0 -76Z", "light"),
  area(oval(0, 34, 29, 30), "wood"),
  stroke(arc(0, 34, 20, 21, 200, 255), 0.8),
  ...face(0, -20, 0.95),
];
const pineapple = (): Shape[] => [
    ...[
      [-150, 40],
      [-30, 40],
      [-128, 56],
      [-52, 56],
      [-108, 66],
      [-72, 66],
      [-90, 74],
    ].map(([a, l]) => area(petal(0, -18, l, 20, a, 0.4, 0), "leaf")),
    area(blob(0, 34, 50, 60, 0.35), "sun"),
    ...[-26, 0, 26].flatMap((x) => [stroke(open([[x - 8, -8], [x, -1], [x + 8, -8]] as Pt[]), 0.8), stroke(open([[x - 8, 76], [x, 69], [x + 8, 76]] as Pt[]), 0.8)]),
    ...[-34, -12, 12, 34].flatMap((x) => [stroke(open([[x - 7, 8], [x, 14], [x + 7, 8]] as Pt[]), 0.8), stroke(open([[x - 7, 62], [x, 55], [x + 7, 62]] as Pt[]), 0.8)]),
    ...face(0, 34, 1.05),
];
const popcorn = (): Shape[] => [
  ...[
    [-34, -36],
    [0, -44],
    [34, -36],
    [-18, -58],
    [18, -58],
    [0, -74],
  ].map(([x, y]) => area(scallop(x, y, 17, 15, 5, 0.34, x), "light")),
  area("M-56 -26H56L42 84C40 90 -40 90 -42 84Z", "accent"),
  area("M-34 -26H-12L-10 88H-28Z", "white", 0.9),
  area("M12 -26H34L28 88H10Z", "white", 0.9),
  area(blob(0, 34, 38, 24, 0.4), "white", 0.9),
  ...face(0, 30, 0.98),
];
const toast = (): Shape[] => [
  area("M-58 -20C-92 -34 -78 -82 -40 -78C-20 -86 20 -86 40 -78C78 -82 92 -34 58 -20V68C58 78 52 82 44 82H-44C-52 82 -58 78 -58 68Z", "wood"),
  area("M-46 -28C-72 -40 -60 -68 -36 -66C-18 -72 18 -72 36 -66C60 -68 72 -40 46 -28V62C46 68 42 70 38 70H-38C-42 70 -46 68 -46 62Z", "light", 0.9),
  area(box(-18, -58, 36, 26, 5), "sun"),
  stroke("M-18 -44L-10 -34M18 -44L10 -34", 0.6),
  ...face(0, 14, 1.2),
];
const apple = (): Shape[] => [
  area("M0 -48C-26 -70 -78 -58 -76 -2C-74 48 -40 86 -14 82C-6 80 6 80 14 82C40 86 74 48 76 -2C78 -58 26 -70 0 -48Z", "accent"),
  stroke("M-22 -50C-12 -42 12 -42 22 -50", 0.9),
  area("M-4 -46C-4 -66 0 -80 10 -92L18 -88C8 -76 6 -62 6 -46Z", "wood"),
  area(petal(9, -68, 46, 25, -16, 0.5, 0.1), "leaf"),
  ...face(0, 10, 1.25),
];
const cookie = (): Shape[] => [
  area(scallop(0, 0, 78, 78, 14, 0.07), "wood"),
  ...[
    [-44, -40, 10],
    [6, -56, 9],
    [48, -34, 11],
    [-58, 14, 8],
    [60, 18, 9],
    [-30, 50, 11],
    [26, 54, 9],
  ].map(([x, y, r]) => area(blob(x, y, r, r * 0.85, 0.3, x), "dark", 0.9)),
  ...face(0, 0, 1.2),
];
const boba = (): Shape[] => [
  area(put([area(box(-5, -112, 11, 84, 3))], 0, 0, 1, 10)[0].g, "accent"),
  area("M-50 -34C-50 -70 50 -70 50 -34Z", "glass"),
  area("M-52 -34H52L38 86C37 94 -37 94 -38 86Z", "light"),
  area(box(-58, -42, 116, 13, 6), "accent2"),
  stroke("M-48 -8C-24 2 24 -16 48 -8", 0.8),
  ...[
    [-24, 78],
    [-6, 80],
    [12, 78],
    [28, 76],
    [-16, 64],
    [3, 66],
    [21, 63],
    [-31, 64],
  ].map(([x, y]) => area(oval(x, y, 8.4), "dark", 0.9)),
  ...face(0, 24, 1.1),
];
const sushi = (): Shape[] => [
  area(blob(0, 36, 82, 36, 0.5), "white"),
  stroke("M-58 52C-54 56 -50 56 -46 52M46 54C50 58 54 58 58 54M-30 60C-26 64 -22 64 -18 60M14 62C18 66 22 66 26 62", 0.7),
  area("M-94 10C-92 -38 -40 -52 6 -50C56 -48 92 -24 94 12C78 24 -78 24 -94 10Z", "accent"),
  stroke("M-66 -26C-58 -14 -56 0 -60 14M-34 -41C-24 -26 -22 0 -26 18M34 -45C42 -28 44 -2 38 18M66 -30C72 -16 74 0 68 14", 0.8),
  area("M-14 -51C-8 -30 -8 40 -12 71H14C10 40 10 -30 16 -50Z", "dark"),
  ...mirror([area(oval(-50, 34, 7, 4.6), "blush", 0.65), ink(oval(-34, 32, 5, 6)), blank(oval(-32.6, 29.4, 1.9))]),
];
const cherries = (): Shape[] => [
  stroke("M-34 22C-30 -20 -6 -58 24 -78M36 30C40 -10 36 -50 24 -78", 1.3),
  area(petal(24, -78, 62, 32, 14, 0.5, 0.1), "leaf"),
  stroke("M32 -76L72 -66", 0.7),
  area("M-34 14C-54 2 -78 14 -78 42C-78 72 -56 86 -36 86C-14 86 4 70 4 44C4 16 -16 4 -34 14Z", "accent"),
  area("M36 22C18 10 -2 24 -2 48C-2 76 18 90 38 90C58 90 78 76 78 48C78 22 56 10 36 22Z", "accent"),
  ...face(-37, 46, 0.8),
  ...face(38, 50, 0.8),
];

/* --------------------------------- seasons --------------------------------- */

const turkey = (): Shape[] => [
  ...Array.from({ length: 9 }, (_, i) => [area(petal(0, 22, 108, 34, -172 + i * 20.5, 0.72, 0.9), (["accent", "sun", "wood"] as const)[i % 3]), area(petal(0, 22, 84, 17, -172 + i * 20.5, 0.76, 0.8), "light", 0.75)]).flat(),
  ...mirror([area("M-22 82C-34 86 -34 96 -28 98C-22 94 -22 98 -18 98C-14 98 -14 94 -8 98C-4 94 -6 86 -14 82Z", "sun")]),
  area(blob(0, 30, 48, 56, 0.25), "wood"),
  ...mirror([area("M-44 26C-62 40 -62 66 -46 74C-36 64 -34 44 -36 30Z", "accent")]),
  area(oval(0, 54, 26, 27), "light", 0.8),
  ...eyes(17, -2, 6),
  area(poly([[-9, 8], [9, 8], [0, 22]] as Pt[]), "sun"),
  area("M4 16C12 18 14 32 8 38C2 38 0 28 2 20Z", "accent", 0.9),
];
const acorn = (): Shape[] => [
  area("M-52 -8C-54 44 -20 76 0 92C20 76 54 44 52 -8Z", "wood"),
  area("M-6 -58C-8 -76 -2 -86 6 -92L14 -88C6 -80 4 -70 6 -58Z", "dark"),
  area("M-66 -8C-70 -44 -40 -64 0 -64C40 -64 70 -44 66 -8C40 4 -40 4 -66 -8Z", "accent"),
  stroke("M-60 -30C-30 -18 30 -18 60 -30M-42 -50C-20 -42 20 -42 42 -50M-36 -4C-40 -24 -32 -44 -18 -60M36 -4C40 -24 32 -44 18 -60M0 1V-64", 0.7),
  ...face(0, 24, 1.05),
];
const pie = (): Shape[] => [
  stroke("M-24 -60C-32 -70 -16 -78 -24 -90M4 -62C-4 -72 12 -80 4 -94M32 -60C24 -70 40 -78 32 -90", 1),
  area("M-78 10H78L58 64C56 68 -56 68 -58 64Z", "metal"),
  area("M-88 8C-80 -58 80 -58 88 8Z", "wood"),
  ...[-46, 0, 46].map((x) => area(petal(x, -4 + (x ? 2 : -4), 22, 11, -90, 0.5, 0.2), "accent", 0.9)),
  area([...wave(-92, 92, 8, 23, 9), { op: "L", p: [90, 18] }, { op: "L", p: [-90, 18] }, { op: "Z", p: [] }], "sun"),
  ...face(0, 40, 0.95),
];
const mapleLeaf = (): Shape[] => [area("M0 -96L16 -62L38 -76L34 -38L74 -48L64 -24L90 -10L48 20L54 38L6 32L10 92H-6L-6 32L-54 38L-48 20L-90 -10L-64 -24L-74 -48L-34 -38L-38 -76L-16 -62Z", "accent"), stroke("M0 32V-70M0 26L-40 -46M0 26L40 -46M0 30L-64 -14M0 30L64 -14", 0.8)];
const hauntedHouse = (): Shape[] => [
  area(box(26, -92, 16, 36, 1), "dark"),
  area("M-62 92L-54 -28H54L62 92Z", "light"),
  area("M-76 -22L-34 -70L-4 -96L30 -66L76 -22C60 -14 -60 -14 -76 -22Z", "dark"),
  area("M-20 92V56C-20 28 20 28 20 56V92Z", "wood"),
  stroke("M-7 38V92M7 38V92", 0.7),
  area(oval(12, 66, 2.8), "sun", 0.8),
  area("M-46 28V6C-46 -8 -24 -8 -24 6V28Z", "sun", 0.9),
  stroke("M-35 -4V28M-46 12H-24", 0.8),
  area("M24 28V6C24 -8 46 -8 46 6V28Z", "sun", 0.9),
  stroke("M35 -4V28M24 12H46", 0.8),
  area(oval(-2, -56, 12), "sun", 0.9),
  stroke("M-2 -68V-44M-14 -56H10", 0.8),
  stroke("M-54 52L-34 56M-57 64L-42 67M56 56L38 60M58 70L46 72M-52 -4L-49 14", 0.8),
];
const spider = (): Shape[] => [
  stroke("M0 -100V-44", 0.9),
  ...mirror([stroke("M-40 -6C-60 -26 -76 -24 -88 -2M-46 10C-68 2 -86 10 -94 34M-44 28C-64 30 -78 46 -82 66M-34 42C-48 52 -56 66 -56 84", 1.5)]),
  area(oval(0, 14, 50, 46), "dark"),
  area(oval(0, 14, 40, 36), "main", 0.8),
  ...face(0, 8, 1.2),
  area(poly([[-6, 21], [-2, 30], [1, 22]] as Pt[]), "white", 0.6),
];
const candy = (): Shape[] => [
  area("M-46 0C-66 -34 -92 -42 -104 -34C-96 -14 -96 14 -104 34C-92 42 -66 34 -46 0Z", "accent2"),
  area("M46 0C66 -34 92 -42 104 -34C96 -14 96 14 104 34C92 42 66 34 46 0Z", "accent2"),
  stroke("M-60 -4L-90 -20M-60 4L-90 20M60 -4L90 -20M60 4L90 20", 0.8),
  area(oval(0, 0, 54, 48), "accent"),
  area("M-34 -37C-20 -16 -20 16 -34 37C-26 42 -18 45 -10 47C4 16 4 -16 -10 -47C-18 -45 -26 -42 -34 -37Z", "white", 0.9),
  area("M16 -46C30 -16 30 16 16 46C26 43 34 38 40 32C52 10 52 -10 40 -32C34 -38 26 -43 16 -46Z", "white", 0.9),
];
const candyCane = (): Shape[] => [
  area("M10 88V-36C10 -56 -22 -56 -22 -36V-26C-22 -14 -46 -14 -46 -26V-36C-46 -88 34 -88 34 -36V88C34 100 10 100 10 88Z", "white"),
  ...[80, 54, -8, -34].map((y) => area(poly([[10, y + 8], [34, y - 8], [34, y - 22], [10, y - 6]] as Pt[]), "accent", 0.9)),
  area("M-12 -75L-3 -51C2 -51 7 -47 9 -43L30 -55C22 -72 4 -79 -12 -75Z", "accent", 0.9),
  area("M-44 -46L-22 -40C-22 -46 -18 -49 -14 -50L-26 -72C-36 -68 -42 -58 -44 -46Z", "accent", 0.9),
  area("M22 18C6 -4 -26 0 -24 18C-22 36 6 34 22 22C38 34 66 36 68 18C70 0 38 -4 22 18Z", "leaf"),
  area("M18 28L4 58L16 54L22 32L30 54L42 58L26 28Z", "leaf"),
  area(oval(22, 20, 9), "sun"),
];
const santa = (): Shape[] => [
  area("M-50 -24C-60 -86 40 -110 66 -62C74 -46 78 -34 80 -22C68 -30 62 -40 54 -42L52 -20Z", "accent"),
  area(scallop(80, -14, 12, 12, 8, 0.22), "white"),
  area(oval(0, 6, 50, 44), "light"),
  area("M-54 4C-60 52 -34 98 0 98C34 98 60 52 54 4C44 24 30 26 18 22C8 32 -8 32 -18 22C-30 26 -44 24 -54 4Z", "white"),
  stroke("M-34 54C-28 60 -22 60 -18 54M18 54C22 60 28 60 34 54M-8 78C-4 84 4 84 8 78", 0.8),
  area("M0 24C-12 12 -34 18 -38 32C-22 42 -6 40 0 30C6 40 22 42 38 32C34 18 12 12 0 24Z", "white"),
  area(oval(0, 17, 9.5, 8), "blush"),
  ...eyes(18, -2, 5.6),
  ...mirror([area(oval(-31, 12, 7, 4.8), "blush", 0.65)]),
  area(box(-58, -36, 116, 22, 11), "white"),
];
const sleigh = (): Shape[] => [
  ...put(THINGS.present.draw(), 14, -36, 0.46, 6),
  ...put(THINGS.present.draw(), 52, -28, 0.36, -10),
  area(softStar(-18, -52, 17, 12), "sun"),
  area("M-96 -34C-104 -52 -84 -62 -74 -50C-66 -40 -72 -14 -52 -12H70C88 -14 84 -52 104 -52C116 -36 104 40 66 42H-40C-78 42 -92 6 -96 -34Z", "accent"),
  stroke("M-72 0C-40 14 50 16 90 -6", 0.9),
  area(softStar(8, 24, 13), "sun", 0.9),
  stroke("M-30 42V64M46 42V64", 1.5),
  stroke("M-104 46C-110 60 -98 66 -84 66H78C98 66 108 54 102 42", 2),
];
const mitten = (): Shape[] => [
  area("M-40 50L-46 -20C-50 -96 44 -100 44 -26L43 -10C62 -22 82 -10 74 8C66 26 50 34 38 50Z", "accent"),
  area(box(-50, 44, 98, 36, 12), "white"),
  stroke("M-32 46V78M-14 46V78M4 46V78M22 46V78M38 46V78", 0.7),
  area(heart(-2, -28, 20), "white"),
  stroke(wave(-43, 40, 22, 14, 5), 0.8),
];
const snowGlobe = (): Shape[] => [
  area(oval(0, -14, 76), "glass"),
  area("M-70 16C-40 2 40 2 70 16C58 46 30 62 0 62C-30 62 -58 46 -70 16Z", "white", 0.9),
  ...put(THINGS["christmas-tree"].draw(), -14, -14, 0.52),
  ...put(THINGS.house.draw(), 34, 6, 0.3),
  ...[
    [-46, -34],
    [-30, -62],
    [22, -62],
    [48, -34],
    [30, -34],
    [-52, -6],
    [4, -78],
  ].map(([x, y]) => area(oval(x, y, 3.6), "white", 0.7)),
  area("M-62 56H62L74 92C76 98 -76 98 -74 92Z", "wood"),
  area(box(-66, 50, 132, 14, 6), "accent"),
];
const bell = (): Shape[] => [
  area(oval(0, 72, 15, 14), "dark"),
  area("M0 -72C44 -72 46 -20 50 20C52 40 62 48 72 58C74 70 -74 70 -72 58C-62 48 -52 40 -50 20C-46 -20 -44 -72 0 -72Z", "sun"),
  stroke("M-54 34C-20 44 20 44 54 34", 0.9),
  area("M0 -70C-14 -98 -58 -98 -54 -74C-52 -58 -20 -60 0 -70Z", "accent"),
  area("M0 -70C14 -98 58 -98 54 -74C52 -58 20 -60 0 -70Z", "accent"),
  area(oval(0, -70, 10), "accent"),
  ...face(0, -6, 1),
];
const chickEgg = (): Shape[] => {
  const c = THINGS["dino-egg"].draw();
  return [
    area("M-3 -56C-14 -70 -10 -78 -6 -76C-2 -74 0 -66 0 -62C2 -70 8 -78 13 -74C16 -68 6 -60 3 -56Z", "sun"),
    area(oval(0, -10, 47, 48), "sun"),
    ...mirror([area("M-44 0C-64 -8 -70 -24 -62 -28C-52 -30 -42 -20 -38 -10Z", "sun")]),
    ...eyes(17, -18, 6),
    ...mirror([area(oval(-29, -7, 6, 4), "blush", 0.65)]),
    area(poly([[-8, -10], [8, -10], [0, 0]] as Pt[]), "accent"),
    ...c.slice(-5, -4),
    ...[-36, 0, 36].map((x) => area(heart(x, 44 + (x ? 0 : 10), 10), "blush", 0.85)),
    stroke(wave(-42, 42, 74, 14, 5), 0.8),
  ];
};
const loveLetter = (): Shape[] => [
  area(box(-82, -44, 164, 116, 6), "light"),
  stroke("M-82 70L-16 8M82 70L16 8", 0.9),
  area("M-80 -44H80L8 24C3 28 -3 28 -8 24Z", "blush"),
  area(heart(0, 14, 25), "accent"),
  area(heart(-52, -74, 13, -14), "accent"),
  area(heart(48, -80, 16, 14), "accent"),
  area(heart(0, -92, 10), "blush"),
];
const loveJar = (): Shape[] => [
  area("M-54 -44C-66 -36 -70 -26 -70 -14V72C-70 86 -60 92 -48 92H48C60 92 70 86 70 72V-14C70 -26 66 -36 54 -44Z", "glass"),
  ...[
    [-40, 70, 14, -12],
    [-6, 74, 14, 8],
    [30, 70, 15, -8],
    [-22, 46, 13, 14],
    [12, 46, 14, -10],
    [46, 44, 13, 12],
    [-48, 40, 12, -6],
    [-34, 18, 12, 10],
    [0, 18, 13, 0],
    [34, 16, 12, -14],
    [16, -8, 11, 10],
    [-16, -8, 11, -8],
  ].map(([x, y, r, a], i) => area(heart(x, y, r, a), i % 3 ? "accent" : "blush", 0.9)),
  area(box(-58, -58, 116, 18, 6), "wood"),
  area("M-50 -58C-60 -78 60 -78 50 -58Z", "accent2"),
];
const yarn = (): Shape[] => [
  stroke("M44 44C70 70 96 64 90 46C86 34 70 42 78 56C88 74 108 74 116 66", 1.1),
  area(oval(0, 0, 66, 64), "accent2"),
  stroke("M-60 -26C-30 -52 24 -60 48 -44M-66 -4C-30 -34 36 -44 62 -22M-62 22C-34 -4 40 -20 66 4M-46 -46C-56 -8 -40 40 -8 63M-20 -61C-34 -14 -14 40 22 60M10 -63C0 -20 14 24 46 45", 0.8),
];
const violin = (): Shape[] => [
  area(box(-7, -104, 14, 70, 3), "wood"),
  area("M-8 -100C-22 -108 -14 -122 0 -118C14 -122 22 -108 8 -100Z", "wood"),
  ...mirror([area(oval(-15, -98, 6, 4), "dark", 0.8), area(oval(-15, -86, 6, 4), "dark", 0.8)]),
  area("M0 -44C30 -50 46 -36 40 -14C32 -4 32 8 42 16C62 40 46 84 0 84C-46 84 -62 40 -42 16C-32 8 -32 -4 -40 -14C-46 -36 -30 -50 0 -44Z", "accent"),
  area("M-8 -58H8L10 8H-10Z", "dark"),
  ...mirror([stroke("M-26 14C-32 18 -28 26 -24 30C-20 36 -22 42 -28 42", 1)]),
  area("M-18 34H18L14 28H-14Z", "wood"),
  area("M-10 50H10L6 76H-6Z", "dark"),
  stroke("M-4 -58V50M0 -58V50M4 -58V50", 0.45),
];
const treasure = (): Shape[] => [
  area(oval(-34, -20, 15), "sun"),
  area(oval(0, -28, 16), "sun"),
  area(oval(34, -20, 15), "sun"),
  area(softStar(18, -34, 13), "accent2", 0.9),
  area("M-84 -30C-84 -84 84 -84 84 -30L74 -34C66 -64 -66 -64 -74 -34Z", "wood"),
  stroke("M-46 -66L-42 -53M46 -66L42 -53", 0.9),
  area(box(-84, -14, 168, 86, 5), "wood"),
  stroke("M-84 14H84M-84 44H84", 0.7),
  area(box(-60, -14, 16, 86), "sun"),
  area(box(44, -14, 16, 86), "sun"),
  area(box(-18, -22, 36, 40, 6), "sun"),
  area(oval(0, -6, 5.6), "dark", 0.8),
  stroke("M0 -2V8", 1.6),
];
const narwhal = (): Shape[] => [
  area("M-70 -46L-122 -98L-56 -60Z", "sun"),
  stroke("M-104 -76L-94 -88M-90 -64L-79 -78M-79 -54L-68 -69", 0.8),
  ...THINGS.whale.draw().slice(1),
];
const wand = (): Shape[] => [
  area(put([area(box(-6, 10, 12, 96, 5))], 0, 0, 1, -24)[0].g, "wood"),
  area("M8 26C30 40 34 66 24 88C16 76 8 66 -2 62Z", "accent2"),
  area("M14 24C44 30 60 50 60 74C46 66 34 60 22 60Z", "blush"),
  area(softStar(0, -20, 60), "sun"),
  ...face(0, -22, 1.05),
  area(softStar(72, -58, 13), "sun"),
  area(softStar(-74, -44, 10), "sun"),
  area(softStar(58, 6, 8), "sun"),
];

/* --------------------------------- animals --------------------------------- */

const dressed = (key: string, w: Parameters<typeof wear>[0], held: Parameters<typeof drawCritter>[2] = "none") => (): Shape[] => [...drawCritter(CRITTERS[key], "sit", held), ...wear(w, createRng(7))];
const reindeer = (): Shape[] => [...drawCritter(CRITTERS.deer, "sit", "gift"), area(oval(0, 12, 9.5, 8), "accent"), ...wear("scarf", createRng(7))];

const t = (name: string, draw: () => Shape[]): Thing => ({ name, draw });

/** Every single subject, by key. */
export const OBJECTS: Record<string, Thing> = {
  ...THINGS,
  racecar: t("Race car", raceCar), police: t("Police car", policeCar), "garbage-truck": t("Garbage truck", garbageTruck), mixer: t("Cement mixer", cementMixer), "monster-truck": t("Monster truck", monsterTruck), submarine: t("Submarine", submarine), scooter: t("Scooter", scooter), bicycle: t("Bicycle", bicycle),
  robot: t("Robot", robot), moon: t("Moon", moon), sun: t("Sun", sunFace), alien: t("Alien", alien), satellite: t("Satellite", satellite), "space-cat": t("Space cat", spaceCat("cat")), "space-bear": t("Space bear", spaceCat("bear")),
  burger: t("Burger", burger), fries: t("Fries", fries), avocado: t("Avocado", avocado), pineapple: t("Pineapple", pineapple), popcorn: t("Popcorn", popcorn), toast: t("Toast", toast), apple: t("Apple", apple), cookie: t("Cookie", cookie), boba: t("Bubble tea", boba), sushi: t("Sushi", sushi), cherries: t("Cherries", cherries),
  turkey: t("Turkey", turkey), acorn: t("Acorn", acorn), pie: t("Pie", pie), "maple-leaf": t("Maple leaf", mapleLeaf),
  "haunted-house": t("Haunted house", hauntedHouse), spider: t("Spider", spider), candy: t("Candy", candy), "witch-cat": t("Witch cat", dressed("cat", "witch")), "witch-bear": t("Witch bear", dressed("bear", "witch", "star")),
  "candy-cane": t("Candy cane", candyCane), santa: t("Santa", santa), sleigh: t("Sleigh", sleigh), mitten: t("Mitten", mitten), "snow-globe": t("Snow globe", snowGlobe), bell: t("Bell", bell), reindeer: t("Reindeer", reindeer), "santa-bear": t("Santa bear", dressed("bear", "santa", "gift")), "santa-cat": t("Christmas cat", dressed("cat", "santa", "star")),
  "chick-egg": t("Hatching chick", chickEgg), "easter-bunny": t("Easter bunny", dressed("bunny", "bow", "flower")),
  "love-letter": t("Love letter", loveLetter), "heart-jar": t("Jar of hearts", loveJar),
  yarn: t("Yarn", yarn), violin: t("Violin", violin),
  treasure: t("Treasure chest", treasure), narwhal: t("Narwhal", narwhal), wand: t("Magic wand", wand), "wizard-cat": t("Wizard cat", dressed("cat", "witch", "star")),
};
