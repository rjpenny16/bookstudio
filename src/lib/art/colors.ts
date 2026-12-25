import type { Shape, Tone } from "./shapes";

/** Named crayon colors. Covers color drawings in with them, and color by number books name them in their keys. */
export const CRAYONS = {
  Red: "#e8605a",
  Orange: "#f59b4c",
  Yellow: "#ffd34f",
  Green: "#5fae6b",
  "Light green": "#a9d47a",
  Blue: "#5a9bd8",
  "Light blue": "#aedcf3",
  Purple: "#a184cf",
  Pink: "#f7a5bd",
  Brown: "#a87850",
  Tan: "#eacb9f",
  Gray: "#b4bdc8",
  Black: "#4b4754",
  White: "#ffffff",
} as const;

export type Crayon = keyof typeof CRAYONS;

/** What each part of a drawing is colored when the subject doesn't say. */
export const TONE_CRAYON: Record<Tone, Crayon> = {
  main: "Orange", light: "Tan", accent: "Red", accent2: "Blue", dark: "Black", petal: "Pink", petal2: "Yellow", center: "Orange", leaf: "Green", stem: "Green",
  sky: "Light blue", ground: "Light green", water: "Blue", wood: "Brown", sun: "Yellow", white: "White", blush: "Pink", metal: "Gray", glass: "Light blue",
};

type Coat = Partial<Record<Tone, Crayon>>;

/** The colors a subject really is. */
const COATS: Record<string, Coat> = {
  cat: { light: "Tan" },
  dog: { main: "Tan", light: "White", accent: "Brown" },
  bunny: { main: "White", light: "Pink" },
  bear: { main: "Brown", light: "Tan" },
  panda: { main: "White", light: "White", dark: "Black" },
  fox: { main: "Orange", light: "White" },
  wolf: { main: "Gray", light: "White" },
  raccoon: { main: "Gray", light: "White" },
  koala: { main: "Gray", light: "White" },
  mouse: { main: "Gray", light: "Pink" },
  pig: { main: "Pink", light: "Tan", dark: "Brown" },
  cow: { main: "White", light: "Pink", accent: "Brown" },
  sheep: { main: "White", light: "Pink", white: "White", accent: "Pink" },
  goat: { main: "White", light: "Tan" },
  lion: { main: "Yellow", light: "Tan", accent: "Brown" },
  tiger: { main: "Orange", light: "White" },
  zebra: { main: "White", light: "Gray" },
  horse: { main: "Brown", light: "Tan", accent: "Black", accent2: "Black" },
  unicorn: { main: "White", light: "Pink", accent2: "Purple" },
  elephant: { main: "Gray", light: "Pink", accent: "Gray" },
  hippo: { main: "Purple", light: "Pink" },
  monkey: { main: "Brown", light: "Tan" },
  giraffe: { main: "Yellow", light: "Tan", accent: "Brown" },
  deer: { main: "Brown", light: "Tan" },
  hedgehog: { main: "Tan", light: "White", accent: "Brown" },
  squirrel: { main: "Orange", light: "Tan", accent: "Brown" },
  frog: { main: "Green", light: "Light green" },
  sloth: { main: "Brown", light: "Tan" },
  hamster: { main: "Tan", light: "White" },
  otter: { main: "Brown", light: "Tan" },
  "cat-patch": { main: "White", light: "Pink", accent: "Orange" },
  "cat-siamese": { main: "Tan", light: "White", dark: "Brown" },
  "cat-fluffy": { main: "Gray", light: "White" },
  "cat-tuxedo": { main: "Black", light: "White" },
  "dog-shiba": { main: "Orange", light: "White" },
  "dog-poodle": { main: "Pink", light: "White", accent: "Pink" },
  "dog-dalmatian": { main: "White", light: "White", accent: "Black" },
  "dog-pug": { main: "Tan", light: "White" },
  "dog-corgi": { main: "Orange", light: "White" },
  owl: { main: "Brown", light: "Tan", accent: "Orange" },
  penguin: { main: "Blue", light: "White" },
  chick: { main: "Yellow" },
  duck: { main: "Yellow", light: "White" },
  flamingo: { main: "Pink", accent2: "Pink", accent: "Pink" },
  parrot: { main: "Green", accent: "Red", accent2: "Blue" },
  toucan: { main: "Black", light: "White", accent: "Red" },
  whale: { main: "Blue", light: "White" },
  dolphin: { main: "Light blue", light: "White" },
  octopus: { main: "Purple", light: "Pink" },
  crab: { main: "Red" },
  jellyfish: { main: "Pink", light: "White", accent: "Purple" },
  turtle: { main: "Green", light: "Light green", accent: "Brown" },
  seahorse: { main: "Yellow", accent: "Orange" },
  starfish: { main: "Orange", light: "Yellow" },
  shark: { main: "Gray", light: "White" },
  longneck: { main: "Green", light: "Light green", accent: "Yellow" },
  trex: { main: "Green", light: "Light green", accent: "Orange" },
  triceratops: { main: "Blue", light: "White", accent: "Orange" },
  stegosaurus: { main: "Light green", accent: "Purple", light: "Yellow" },
  pterodactyl: { main: "Purple", accent: "Orange" },
  "dino-egg": { main: "Green", light: "White", accent: "Light blue" },
  car: { main: "Red" },
  truck: { main: "Blue" },
  train: { main: "Blue" },
  tractor: { main: "Green" },
  firetruck: { main: "Red" },
  plane: { main: "Light blue", accent: "Red" },
  helicopter: { main: "Blue" },
  boat: { main: "Red" },
  balloon: { main: "Yellow", accent: "Red" },
  rocket: { main: "Red", light: "White", accent2: "Blue" },
  planet: { main: "Purple" },
  butterfly: { main: "Purple", accent: "Pink", accent2: "Yellow" },
  dragon: { main: "Green", light: "Light green", accent: "Purple" },
  mermaid: { accent2: "Orange", accent: "Purple" },
  bat: { main: "Purple" },
  mug: { main: "Blue", accent2: "Red" },
  racecar: { main: "Red" },
  police: { main: "Blue" },
  mixer: { main: "Orange" },
  "monster-truck": { main: "Green" },
  scooter: { main: "Light blue" },
  robot: { main: "Light blue" },
  "garbage-truck": { main: "Green" },
  narwhal: { main: "Blue", light: "White" },
  snail: { main: "Orange", light: "Tan" },
  "space-cat": { main: "Orange" },
  "space-bear": { main: "Brown" },
  "witch-cat": { main: "Black", light: "White" },
  "witch-bear": { main: "Brown" },
  "wizard-cat": { main: "Gray", light: "White" },
  reindeer: { main: "Brown", light: "Tan" },
  "santa-bear": { main: "Brown", light: "Tan" },
  "santa-cat": { main: "Gray", light: "White" },
  "easter-bunny": { main: "White", light: "Pink" },
  yarn: { accent2: "Pink" },
  alien: { accent2: "Green" },
};

/** Fix the colors of a subject's own parts, so they survive being mixed with others in one drawing. */
export function paint(shapes: Shape[], key: string): Shape[] {
  const coat = COATS[key];
  if (!coat) return shapes;
  return shapes.map((s) => (s.color || !coat[s.tone] ? s : { ...s, color: CRAYONS[coat[s.tone]!] }));
}

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** The crayon a shape is colored with. */
export function crayonOf(s: Shape): Crayon {
  if (!s.color) return TONE_CRAYON[s.tone];
  const c = rgb(s.color);
  let best: Crayon = "White";
  let d = Infinity;
  for (const [name, hex] of Object.entries(CRAYONS) as Array<[Crayon, string]>) {
    const k = rgb(hex);
    const e = (c[0] - k[0]) ** 2 + (c[1] - k[1]) ** 2 + (c[2] - k[2]) ** 2;
    if (e < d) [d, best] = [e, name];
  }
  return best;
}
