import { createRng, randInt, shuffle, type Rng } from "@/lib/generators/rng";
import { paint } from "./colors";
import { BIRDS, CRITTERS, drawCritter, HEAD_AT, wear, type Held, type Pose, type Wear } from "./critters";
import { bouquetPage, framedPage, gardenPage, haloPage, mandalaPage, patternNo, PATTERN_COUNT, portrait, quiltPage, wreathPage } from "./ornate";
import { babyPage, crowdPage, framePage, scenePage, skyPage, tilesPage, windowPage, type Setting } from "./scene";
import { OBJECTS } from "./treats";
import { boundsOf } from "./path";
import { put, type Art, type Shape } from "./shapes";

/**
 * What a book can be about. A theme lists the subjects that belong to it;
 * `planDrawings` turns that into a run of pages where no two are the same
 * drawing, mixing full scenes, crowds, framed portraits and sticker sheets.
 */

export interface Theme {
  id: string;
  /** Shown to people: "Ocean animals". */
  label: string;
  /** For listing copy: "whales, dolphins, sea turtles". */
  examples: string;
  match: RegExp;
  /** Animals (they can sit, walk, lie down, dress up and hold things). */
  critters?: string[];
  /** Other subjects, from the object and bird lists. */
  objects?: string[];
  settings: Setting[];
  wears?: Wear[];
  helds?: Held[];
  /** Pages made of ornament instead of subjects. */
  ornate?: Array<"mandala" | "bouquet" | "garden" | "wreath" | "pattern" | "quilt" | "portrait" | "halo">;
}

const WEARS: Wear[] = ["none", "bow", "flowers", "scarf", "bandana", "partyhat", "crown"];
const HELDS: Held[] = ["none", "heart", "star", "flower", "balloon"];
const CATS = ["cat", "cat-patch", "cat-siamese", "cat-fluffy", "cat-tuxedo"];
const DOGS = ["dog", "dog-shiba", "dog-poodle", "dog-dalmatian", "dog-pug", "dog-corgi"];

export const THEMES: Theme[] = [
  { id: "ocean", label: "Ocean animals", examples: "whales, dolphins, sea turtles, octopuses and crabs", match: /\b(ocean|sea|under ?sea|under ?water|marine|fish|whales?|dolphins?|sharks?|octopus|turtles?|aquarium|beach|mermaids?|narwhals?)\b/, critters: ["otter"], objects: ["whale", "dolphin", "octopus", "crab", "jellyfish", "turtle", "fish", "clownfish", "seahorse", "starfish", "shark", "narwhal", "penguin", "submarine", "mermaid"], settings: ["undersea"], wears: ["none", "bow", "scarf"] },
  { id: "dinosaurs", label: "Dinosaurs", examples: "T. rex, triceratops, long-necks and baby dinosaurs", match: /\b(dinos?|dinosaurs?|t[ .-]?rex|jurassic|prehistoric)\b/, objects: ["trex", "triceratops", "longneck", "stegosaurus", "pterodactyl", "dino-egg", "dragon"], settings: ["prehistoric", "jungle", "desert", "forest"] },
  { id: "vehicles", label: "Trucks and things that go", examples: "fire trucks, diggers, race cars, trains and planes", match: /\b(vehicles?|trucks?|cars?|trains?|planes?|airplanes?|tractors?|diggers?|construction|transport\w*|things that go|fire ?trucks?|race ?cars?|monster trucks?|machines?)\b/, objects: ["firetruck", "digger", "train", "racecar", "bus", "tractor", "monster-truck", "police", "garbage-truck", "mixer", "truck", "car", "plane", "helicopter", "boat", "submarine", "balloon", "scooter", "bicycle", "rocket"], settings: ["road"] },
  { id: "space", label: "Outer space", examples: "rockets, astronauts, planets, robots and friendly aliens", match: /\b(space|planets?|rockets?|astronauts?|galaxy|solar system|aliens?|robots?|moon|stars? and)\b/, objects: ["rocket", "astronaut", "planet", "ufo", "alien", "robot", "satellite", "moon", "sun", "space-cat", "space-bear"], settings: ["space"] },
  { id: "unicorns", label: "Unicorns and magic", examples: "unicorns, dragons, mermaids, castles and rainbows", match: /\b(unicorns?|fairy ?tales?|fairies|fairy|magic\w*|dragons?|princess\w*|castles?|fantasy|rainbows?|wizards?|enchanted)\b/, critters: ["unicorn"], objects: ["dragon", "castle", "mermaid", "rainbow", "wand", "mushroom-house", "wizard-cat", "treasure", "narwhal", "butterfly"], settings: ["fairytale", "garden", "sky"], wears: ["none", "crown", "flowers", "bow", "scarf"] },
  { id: "food", label: "Cute food", examples: "smiling cupcakes, donuts, pizza, sushi and bubble tea", match: /\b(food|kawaii|cupcakes?|donuts?|desserts?|sweets|snacks?|bak(ing|ery)|ice ?cream|fruits?|treats)\b/, objects: ["cupcake", "donut", "icecream", "pizza", "boba", "burger", "fries", "strawberry", "avocado", "pineapple", "sushi", "toast", "popcorn", "milkshake", "watermelon", "cookie", "cherries", "apple", "pie", "mug"], settings: ["sweets", "hearts"] },
  { id: "christmas", label: "Christmas", examples: "Santa, reindeer, snowmen, trees and cozy winter animals", match: /\b(christmas|xmas|santa|holidays?|festive|reindeer|advent)\b/, critters: ["bear", "fox", "bunny", "cat", "dog", "mouse", "sheep"], objects: ["santa", "reindeer", "christmas-tree", "snowman", "gingerbread", "stocking", "ornament", "present", "sleigh", "candy-cane", "bell", "mitten", "snow-globe", "santa-bear", "santa-cat", "penguin", "mug", "candle"], settings: ["snow"], wears: ["santa", "beanie", "scarf"], helds: ["gift", "star", "heart", "none"] },
  { id: "halloween", label: "Halloween", examples: "pumpkins, friendly ghosts, witch cats and haunted houses", match: /\b(halloween|spooky|ghosts?|witch\w*|pumpkins?|haunted|creepy|trick or treat)\b/, critters: ["cat", "raccoon", "mouse", "wolf", "fox", "hedgehog"], objects: ["pumpkin", "ghost", "bat", "cauldron", "haunted-house", "spider", "candy", "candy-basket", "witch-cat", "witch-bear", "owl", "moon"], settings: ["spooky"], wears: ["witch"], helds: ["none", "star", "cupcake", "balloon"] },
  { id: "easter", label: "Easter and spring", examples: "bunnies, chicks, eggs, baskets and spring flowers", match: /\b(easter|spring|bunn(y|ies)|chicks?|eggs?)\b/, critters: ["bunny", "sheep", "mouse", "squirrel", "deer"], objects: ["easter-egg", "easter-basket", "chick-egg", "easter-bunny", "chick", "duck", "butterfly", "ladybug", "bee", "sunflower", "snail"], settings: ["meadow", "garden"], wears: ["none", "bow", "flowers"], helds: ["flower", "heart", "none"] },
  { id: "valentine", label: "Love and hearts", examples: "sweet animals, hearts, love letters and treats", match: /\b(valentine'?s?|love|hearts?|romance)\b/, critters: ["bear", "bunny", "fox", "cat", "dog", "koala", "panda", "sloth", "mouse", "elephant"], objects: ["heart", "hearts", "love-letter", "heart-jar", "cupcake", "strawberry", "cherries", "present", "mug"], settings: ["hearts"], wears: ["none", "bow", "flowers"], helds: ["heart", "balloon", "flower", "gift"] },
  { id: "winter", label: "Winter animals", examples: "penguins, foxes in scarves, snowmen and snowy woods", match: /\b(winter|snow\w*|arctic|polar)\b/, critters: ["fox", "bear", "bunny", "wolf", "deer", "raccoon", "cat", "dog", "squirrel", "hedgehog"], objects: ["penguin", "snowman", "mitten", "mug", "snow-globe", "owl", "house"], settings: ["snow"], wears: ["beanie", "scarf"], helds: ["none", "heart", "star"] },
  { id: "autumn", label: "Autumn", examples: "foxes, squirrels, pumpkins, acorns and falling leaves", match: /\b(autumn|fall|harvest|thanksgiving|turkey|leaves)\b/, critters: ["fox", "squirrel", "hedgehog", "raccoon", "bear", "deer", "mouse", "bunny"], objects: ["turkey", "acorn", "pie", "maple-leaf", "owl", "mushroom", "apple", "mug", "mushroom-house", "candle"], settings: ["autumn", "forest"], wears: ["none", "scarf", "beanie"], helds: ["none", "heart"] },
  { id: "farm", label: "Farm animals", examples: "cows, pigs, sheep, horses, chicks and tractors", match: /\b(farms?|farmyard|barn\w*|cows?|pigs?|sheep|goats?|horses?|pon(y|ies)|chickens?|country)\b/, critters: ["cow", "pig", "sheep", "horse", "goat", "dog", "cat", "bunny", "mouse"], objects: ["duck", "chick", "tractor", "sunflower", "turkey"], settings: ["farm", "meadow"], wears: ["none", "bandana", "flowers", "bow"], helds: ["none", "flower", "heart"] },
  { id: "safari", label: "Safari and jungle animals", examples: "lions, elephants, giraffes, monkeys and tigers", match: /\b(safari|jungle|zoo|wild(life)?|lions?|tigers?|elephants?|giraffes?|monkeys?|africa\w*|rain ?forest|zebras?)\b/, critters: ["lion", "elephant", "giraffe", "monkey", "tiger", "zebra", "hippo", "koala", "sloth", "panda", "frog"], objects: ["parrot", "toucan", "flamingo"], settings: ["safari", "jungle"], wears: ["none", "crown", "bandana", "flowers"], helds: ["none", "star", "heart", "balloon"] },
  { id: "woodland", label: "Woodland animals", examples: "foxes, bears, owls, deer and hedgehogs", match: /\b(woodland|forest|fox(es)?|bears?|owls?|deer|hedgehogs?|raccoons?|woods|squirrels?|wolf|wolves|cottage ?core|mushrooms?)\b/, critters: ["fox", "bear", "deer", "hedgehog", "raccoon", "squirrel", "bunny", "wolf", "mouse"], objects: ["owl", "mushroom", "mushroom-house", "snail", "tree", "acorn"], settings: ["forest", "meadow", "autumn"], wears: ["none", "flowers", "scarf", "bandana"], helds: ["none", "flower", "heart", "star"] },
  { id: "cats", label: "Cats and kittens", examples: "tabbies, fluffy cats, Siamese and tuxedo kittens", match: /\b(cats?|kittens?|kitt(y|ies))\b/, critters: CATS, objects: ["yarn", "space-cat", "wizard-cat"], settings: ["cozy", "garden", "hearts", "meadow", "party"], wears: [...WEARS, "beanie", "witch"], helds: [...HELDS, "cupcake", "gift"] },
  { id: "dogs", label: "Dogs and puppies", examples: "pugs, corgis, poodles, dalmatians and shibas", match: /\b(dogs?|pupp(y|ies)|corgis?|pugs?)\b/, critters: DOGS, settings: ["meadow", "cozy", "garden", "hearts", "party"], wears: [...WEARS, "beanie"], helds: [...HELDS, "cupcake", "gift"] },
  { id: "pets", label: "Pets", examples: "cats, dogs, bunnies, hamsters and parrots", match: /\bpets?\b/, critters: [...CATS, ...DOGS, "bunny", "hamster", "mouse"], objects: ["parrot", "clownfish", "turtle"], settings: ["cozy", "meadow", "garden", "hearts"], wears: WEARS, helds: HELDS },
  { id: "birds", label: "Birds", examples: "owls, flamingos, parrots, toucans and penguins", match: /\b(birds?|parrots?|flamingos?|toucans?)\b/, objects: ["owl", "flamingo", "parrot", "toucan", "penguin", "duck", "chick", "turkey", "chick-egg"], settings: ["garden", "jungle", "sky", "forest"] },
  { id: "bugs", label: "Bugs and garden friends", examples: "butterflies, bees, ladybugs, snails and caterpillars", match: /\b(bugs?|insects?|butterfl(y|ies)|bees?|garden|ladybugs?|minibeasts?)\b/, critters: ["frog", "mouse", "hedgehog", "bunny"], objects: ["butterfly", "bee", "ladybug", "snail", "caterpillar", "sunflower", "mushroom", "cactus", "tree"], settings: ["garden", "meadow"], wears: ["none", "flowers"], helds: ["flower", "none", "heart"] },
  { id: "cozy", label: "Cozy moments", examples: "warm mugs, candles, stacked books, house plants and sleepy animals", match: /\b(cozy|cosy|hygge|comfy|cafe|coffee|calm|relax\w*|self[- ]care|bold (and|&) easy)\b/, critters: ["cat", "cat-fluffy", "bear", "bunny", "fox", "sloth", "koala", "dog-corgi", "raccoon", "mouse"], objects: ["mug", "candle", "books", "houseplant", "cactus", "house", "boba", "cookie", "toast", "yarn", "mushroom-house", "pie", "bicycle", "sunflower", "moon"], settings: ["cozy", "hearts", "sweets", "garden"], wears: ["none", "scarf", "beanie", "flowers", "bow"], helds: ["none", "heart", "cupcake", "flower"] },
  { id: "mandalas", label: "Mandalas", examples: "round, repeating designs from simple to detailed", match: /\bmandalas?\b/, settings: [], ornate: ["mandala"] },
  { id: "flowers", label: "Flowers", examples: "bouquets, wreaths and gardens in bloom", match: /\b(flowers?|floral|botanical|bouquets?|roses?|blooms?|wildflowers?|succulents?)\b/, settings: [], ornate: ["bouquet", "garden", "wreath", "bouquet", "garden"] },
  { id: "patterns", label: "Patterns", examples: "repeating patterns, quilts and tiles", match: /\b(patterns?|geometric|quilts?|tiles?|stained glass|zentangle|doodles?|abstract|anti[- ]?stress|stress[- ]?relie\w*)\b/, settings: [], ornate: ["pattern", "quilt", "pattern", "mandala"] },
  { id: "animals", label: "Cute animals", examples: "cats, foxes, bunnies, lions, pandas and more", match: /\b(animals?|creatures?|critters?|cute|babies|baby)\b/, critters: ["cat", "dog", "bunny", "bear", "panda", "fox", "lion", "elephant", "koala", "raccoon", "tiger", "pig", "sheep", "monkey", "sloth", "hedgehog", "giraffe", "deer", "frog", "mouse", "cow", "zebra", "hippo", "wolf", "squirrel", "hamster", "otter", "goat", "horse"], objects: ["owl", "penguin", "whale", "turtle", "chick", "octopus"], settings: ["meadow", "forest", "garden", "hearts", "party"], wears: WEARS, helds: HELDS },
];

export const themeById = (id: string): Theme | undefined => THEMES.find((t) => t.id === id);

/** Every theme a topic names, most specific first; an empty list when it names none. */
export function themesIn(topic: string): Theme[] {
  const t = topic.toLowerCase();
  const hits = THEMES.filter((k) => k.match.test(t));
  // "Cute" and "animals" are descriptions once a real subject is named.
  const named = hits.filter((k) => k.id !== "animals" && !(k.id === "cozy" && hits.length > 1));
  return (named.length ? named : hits).slice(0, 3);
}

/** Themes for a book: what the topic names, else a sensible default for the reader. */
export function themesFor(topic: string, adult: boolean): Theme[] {
  const named = themesIn(topic);
  if (named.length) return named;
  return adult ? [themeById("flowers")!, themeById("mandalas")!, themeById("patterns")!] : [themeById("animals")!];
}

/* --------------------------------- subjects ------------------------------- */

export interface Subject {
  key: string;
  name: string;
  /** The plain drawing (animals sit facing front). */
  draw: () => Shape[];
}

export function subjectOf(key: string): Subject {
  if (key in CRITTERS) return { key, name: CRITTERS[key].name, draw: () => paint(drawCritter(CRITTERS[key], "sit"), key) };
  if (key in BIRDS) return { key, name: BIRDS[key].name, draw: () => paint(BIRDS[key].draw(), key) };
  if (key in OBJECTS) return { key, name: OBJECTS[key].name, draw: () => paint(OBJECTS[key].draw(), key) };
  throw new Error(`No drawing called "${key}"`);
}

/** Whether the library has a drawing under this key. */
export const isSubject = (key: string): boolean => key in CRITTERS || key in BIRDS || key in OBJECTS;

/** All subjects of some themes, without repeats. Ornamental themes borrow flowers and cozy things. */
export function subjectsOf(themes: Theme[]): Subject[] {
  const keys = [...new Set(themes.flatMap((t) => [...(t.objects ?? []), ...(t.critters ?? [])]))];
  return (keys.length ? keys : themeById("bugs")!.objects!).map(subjectOf);
}

const PLACE: Record<string, Setting[]> = {
  whale: ["undersea", "sea"], dolphin: ["undersea", "sea"], narwhal: ["undersea", "sea"], boat: ["sea"], submarine: ["undersea"], penguin: ["snow"], mermaid: ["undersea"], shark: ["undersea"], turtle: ["undersea"], fish: ["undersea"], clownfish: ["undersea"], octopus: ["undersea"], crab: ["undersea"], jellyfish: ["undersea"], seahorse: ["undersea"], starfish: ["undersea"], treasure: ["undersea", "fairytale"], duck: ["meadow", "garden"],
  plane: ["sky"], helicopter: ["sky"], balloon: ["sky"], butterfly: ["garden", "sky"], bee: ["garden", "sky"], parrot: ["jungle", "sky"], toucan: ["jungle"], pterodactyl: ["sky", "prehistoric"], rainbow: ["sky", "garden"], flamingo: ["jungle", "garden"],
  rocket: ["space"], planet: ["space"], ufo: ["space"], alien: ["space"], astronaut: ["space"], satellite: ["space"], moon: ["space"], sun: ["sky"], "space-cat": ["space"], "space-bear": ["space"], robot: ["space", "party"],
  digger: ["site"], mixer: ["site", "road"], tractor: ["farm"], "monster-truck": ["site", "desert"], train: ["meadow", "road"], bicycle: ["garden", "meadow"], scooter: ["road"],
  mug: ["hearts", "sweets"], candle: ["hearts", "sweets"], books: ["hearts", "sweets"], houseplant: ["hearts", "sweets"], cactus: ["hearts", "sweets"], house: ["snow", "meadow"], yarn: ["hearts", "sweets"], ornament: ["sweets"], bell: ["sweets"], stocking: ["sweets", "snow"], mitten: ["snow", "sweets"], "snow-globe": ["sweets"], "candy-cane": ["sweets"], gingerbread: ["sweets", "snow"], present: ["party", "sweets"], candy: ["sweets"], "candy-basket": ["spooky"], spider: ["spooky"], heart: ["hearts"], hearts: ["hearts"], "love-letter": ["hearts"], "heart-jar": ["hearts"], wand: ["sky", "fairytale"], "maple-leaf": ["autumn"], "easter-egg": ["garden", "hearts"], "mushroom-house": ["forest", "garden"], owl: ["forest", "garden"], santa: ["snow"], "wizard-cat": ["fairytale"], dragon: ["fairytale", "prehistoric"], castle: ["fairytale"], snail: ["garden"], caterpillar: ["garden"], ladybug: ["garden"], turkey: ["autumn", "farm"], sunflower: ["garden", "farm"], moonlight: ["space"],
};
for (const k of ["cupcake", "donut", "icecream", "pizza", "boba", "burger", "fries", "strawberry", "avocado", "pineapple", "sushi", "toast", "popcorn", "milkshake", "watermelon", "cookie", "cherries", "apple", "pie"]) PLACE[k] = ["sweets", "hearts"];

/* ---------------------------------- plans --------------------------------- */

/** How a coloring book is drawn. */
export type ColoringStyle = "simple" | "kids" | "bold" | "detailed";

export const STYLES: Record<ColoringStyle, { label: string; hint: string; weight: number; busy: number; detail: number }> = {
  simple: { label: "First coloring", hint: "Ages 1 to 4. One big drawing with very thick lines.", weight: 5, busy: 0, detail: 0 },
  kids: { label: "Kids", hint: "Ages 4 to 8. Fun scenes with thick lines.", weight: 3, busy: 0.6, detail: 0.1 },
  bold: { label: "Bold and easy", hint: "All ages. Simple shapes and thick lines, relaxing to color.", weight: 2.6, busy: 0.5, detail: 0.15 },
  detailed: { label: "Detailed", hint: "Teens and adults. Fine lines and intricate designs.", weight: 1.35, busy: 0.9, detail: 0.75 },
};

export interface Plan {
  /** Unique within a book. */
  key: string;
  /** What's on the page: "Fox in the forest". */
  title: string;
  /** Printed under simple drawings. */
  word?: string;
  draw: (w: number, h: number) => Art;
}

const SETTING_NAME: Record<Setting, string> = { meadow: "in the meadow", farm: "on the farm", forest: "in the forest", jungle: "in the jungle", safari: "on safari", undersea: "under the sea", sea: "at sea", sky: "in the sky", road: "on the road", site: "at work", space: "in space", snow: "in the snow", spooky: "at night", party: "at a party", sweets: "with sprinkles", cozy: "at home", prehistoric: "long ago", fairytale: "in a fairy tale", autumn: "in autumn", desert: "in the desert", garden: "in the garden", hearts: "with hearts" };

interface Entry extends Plan {
  /** What it shows, so the same subject isn't on neighbouring pages. */
  subject: string;
}

const dressUp = (key: string, pose: Pose, held: Held, w: Wear, seed: number) => (): Shape[] => {
  const at = HEAD_AT[pose];
  return [...paint(drawCritter(CRITTERS[key], pose, held), key), ...put(wear(w, createRng(seed)), at.x, at.y, at.s)];
};

/** Every way to draw a subject on its own, best first: animals sit, walk and lie down. */
export function looksOf(key: string): Subject[] {
  if (!(key in CRITTERS)) return [subjectOf(key)];
  return (CRITTERS[key].poses ?? ["sit"]).map((p) => ({ key: `${key}:${p}`, name: CRITTERS[key].name, draw: () => paint(drawCritter(CRITTERS[key], p), key) }));
}

const themeKeys = (list: Theme[], skip: ReadonlySet<string>) => [...new Set(list.flatMap((t) => [...(t.critters ?? []), ...(t.objects ?? [])]))].filter((k) => !skip.has(k));

/** Friends each subject can be drawn with before other themes are asked for pictures. */
const DUOS = 4;

/** How many different pictures the themes hold themselves: each subject in every pose, then beside its friends. */
export function castOnTheme(themes: Theme[], skip: ReadonlySet<string> = new Set()): number {
  const keys = themeKeys(themes, skip);
  return keys.reduce((n, k) => n + Math.min(3, looksOf(k).length), 0) + Math.max(0, Math.min(DUOS, keys.length - 1)) * keys.length;
}

/** A subject's name in the middle of a sentence: "fox", but "T. rex" and "Santa". */
export const inSentence = (s: Subject): string => (/^[A-Z][a-z]/.test(s.name) && !/^(Santa|Siamese)/.test(s.name) ? s.name.charAt(0).toLowerCase() + s.name.slice(1) : s.name);

/** A subject with a small friend beside it, both from one theme: a new picture, still on the subject. */
function duo(a: Subject, b: Subject): Subject {
  return {
    key: `${a.key}+${b.key}`,
    name: `${a.name} and ${inSentence(b)}`,
    draw: () => {
      const big = a.draw();
      const k = boundsOf(big.flatMap((s) => s.g));
      const [w, h] = [k.x1 - k.x0, k.y1 - k.y0];
      const small = b.draw();
      const f = boundsOf(small.flatMap((s) => s.g));
      // Half the size, feet on the same ground, standing clear so each keeps its own outline.
      const size = Math.min((w * 0.52) / (f.x1 - f.x0), (h * 0.5) / (f.y1 - f.y0));
      return [...big, ...put(small, k.x1 + w * 0.03 + 4 - f.x0 * size, k.y1 - f.y1 * size, size)];
    },
  };
}
/** `count` different pictures for a run of activities: the themes' own subjects, then pairs of them, then other themes. `skip`: subjects an activity can't use. `star` goes first. */
export function cast(themes: Theme[], count: number, seed: number, skip: ReadonlySet<string> = new Set(), star?: string): Subject[] {
  const rng = createRng(seed);
  const out: Subject[] = [];
  const seen = new Set<string>();
  const add = (looks: Subject[]) => {
    for (const l of shuffle(rng, looks)) {
      if (out.length >= count || seen.has(l.key)) continue;
      seen.add(l.key);
      out.push(l);
    }
  };
  const rounds = (list: Theme[]) => {
    const keys = themeKeys(list, skip).map(looksOf);
    // Each subject once before any comes back in another pose.
    for (let k = 0; k < 3; k++) add(keys.filter((l) => l[k]).map((l) => l[k]));
  };
  if (star && isSubject(star) && !skip.has(star)) add(looksOf(star).slice(0, 1));
  rounds(themes);
  const own = shuffle(rng, themeKeys(themes, skip)).map((k) => looksOf(k)[0]);
  for (let r = 1; r <= Math.min(DUOS, own.length - 1) && out.length < count; r++) add(own.map((a, i) => duo(a, own[(i + r) % own.length])));
  if (out.length < count) rounds([themeById("animals")!]);
  if (out.length < count) rounds(THEMES);
  return out;
}
/** Pictures every activity can count on without repeating one. */
export const CAST_MAX = 150;

/** The theme ids of a config, as themes. */
export const themesOf = (ids: string[]): Theme[] => {
  const list = ids.map(themeById).filter((t): t is Theme => Boolean(t));
  return list.length ? list : [themeById("animals")!];
};

/** Where a subject belongs, from its own habits or the first theme that has it. */
export function settingOf(key: string, themes: Theme[]): Setting {
  const k = key.split(/[:+]/)[0];
  if (PLACE[k]) return PLACE[k][0];
  const t = [...themes, ...THEMES].find((x) => x.settings.length && (x.critters?.includes(k) || x.objects?.includes(k)));
  return t?.settings[0] ?? "meadow";
}

/** Antlers, horns and manes leave no room for a hat. */
const HATLESS = new Set(["deer", "unicorn", "goat", "cow", "giraffe", "zebra", "horse", "frog", "elephant", "sheep", "dog-poodle", "lion", "hedgehog", "bunny"]);
const HATS = new Set<Wear>(["partyhat", "crown", "beanie", "santa", "witch"]);

function subjectPages(theme: Theme, style: ColoringStyle, rng: Rng): Entry[] {
  const { busy } = STYLES[style];
  const plain = style === "simple";
  const out: Entry[] = [];
  const seed = () => randInt(rng, 1, 2 ** 30);
  const scene = (key: string, id: string, title: string, draw: () => Shape[], setting: Setting, mirrored: boolean, friend?: () => Shape[]): Entry => {
    const s = seed();
    return { key: id, subject: key, title: `${title} ${SETTING_NAME[setting]}`, draw: (w, h) => scenePage(createRng(s), w, h, draw(), { setting, busy, mirrored, friend: friend?.() }) };
  };
  /** For the youngest: one big drawing, then the same friend with a baby, in a frame, or under a few stars. */
  const first = (key: string, name: string, draw: () => Shape[]): Entry[] => {
    const page = (id: string, title: string, make: (w: number, h: number) => Art): Entry => ({ key: `${key}${id}`, subject: key, title, word: name, draw: make });
    return [
      page("", name, (w, h) => scenePage(createRng(1), w, h, draw(), { setting: null, busy: 0 })),
      page("#baby", `Big and little ${name.toLowerCase()}`, (w, h) => babyPage(w, h, draw())),
      page("#frame", `${name} in a frame`, (w, h) => framePage(w, h, draw(), key.length % 3)),
      page("#stars", `${name} and stars`, (w, h) => skyPage(w, h, draw(), key.length % 2 === 0 ? "star" : "heart")),
    ];
  };
  const bare = (key: string, id: string, name: string, draw: () => Shape[], mirrored = false): Entry => ({ key: id, subject: key, title: name, word: name, draw: (w, h) => scenePage(createRng(1), w, h, draw(), { setting: null, busy: 0, mirrored }) });

  for (const key of theme.objects ?? []) {
    const { name, draw } = subjectOf(key);
    if (plain) {
      out.push(...first(key, name, draw));
      continue;
    }
    const places = PLACE[key] ?? theme.settings;
    places.slice(0, 2).forEach((p, i) => out.push(scene(key, `${key}@${p}`, name, draw, p, i % 2 === 1)));
    const pals = [...(theme.objects ?? []), ...(theme.critters ?? [])].filter((k) => k !== key && (PLACE[k] ?? theme.settings).includes(places[0]));
    if (pals.length > 2) {
      const pal = subjectOf(pals[randInt(rng, 0, pals.length - 1)]);
      out.push(scene(key, `${key}+${pal.key}`, `${name} and ${pal.name.toLowerCase()}`, draw, places[0], false, pal.draw));
    }
    const s = seed();
    out.push({ key: `${key}#window`, subject: key, title: `${name} in a round frame`, draw: (w, h) => windowPage(createRng(s), w, h, draw(), places[places.length - 1], busy) });
  }

  for (const key of theme.critters ?? []) {
    const c = CRITTERS[key];
    const poses = c.poses ?? ["sit"];
    if (plain) {
      const name = c.name.replace(/^(Patch|Siamese|Fluffy|Tuxedo) cat$/, "Cat");
      const [sitting, ...rest] = first(key, name, () => paint(drawCritter(c, "sit"), key));
      out.push(sitting, ...poses.slice(1, 2).map((p) => bare(key, `${key}:${p}`, name, () => paint(drawCritter(c, p), key), true)), ...rest);
      continue;
    }
    const wears = shuffle(rng, (theme.wears ?? ["none"]).filter((w) => !(HATLESS.has(key) && HATS.has(w)) && !(key === "frog" && w === "flowers")));
    const helds = shuffle<Held>(rng, theme.helds ?? ["none"]);
    const settings = shuffle(rng, theme.settings);
    // A dressed-up sitting page, then the other poses, then more outfits.
    const looks: Array<[Pose, Held, Wear]> = [
      ["sit", helds[0], wears[0] ?? "none"],
      ...poses.filter((p) => p !== "sit").map((p, i): [Pose, Held, Wear] => [p, "none", wears[(i + 1) % Math.max(1, wears.length)] ?? "none"]),
      ...Array.from({ length: Math.min(6, Math.max(helds.length, wears.length) - 1) }, (_, i): [Pose, Held, Wear] => ["sit", helds[(i + 1) % helds.length], wears[(i + 2) % Math.max(1, wears.length)] ?? "none"]),
    ];
    const seen = new Set<string>();
    looks.forEach(([pose, held, w], i) => {
      const setting = settings[i % settings.length];
      const look = `${pose}/${held}/${w}`;
      if (seen.has(look)) return;
      seen.add(look);
      const s = seed();
      const draw = dressUp(key, pose, held, w, s);
      if (i === 3) out.push({ key: `${key}#window`, subject: key, title: `${c.name} in a round frame`, draw: (W, H) => windowPage(createRng(s), W, H, draw(), setting, busy) });
      else out.push(scene(key, `${key}:${look}@${setting}`, c.name, draw, setting, i % 2 === 1));
    });
  }
  return out;
}

function groupPages(theme: Theme, style: ColoringStyle, rng: Rng, n: number): Entry[] {
  const subs = subjectsOf([theme]);
  const { busy } = STYLES[style];
  if (subs.length < 5) return [];
  return Array.from({ length: n }, (_, i): Entry => {
    const s = randInt(rng, 1, 2 ** 30);
    const set = shuffle(rng, subs).slice(0, 12).map((k) => k.draw);
    return i % 2 === 0
      ? { key: `${theme.id}#crowd${i}`, subject: "crowd", title: `${theme.label} all together`, draw: (w, h) => crowdPage(createRng(s), w, h, set, busy) }
      : { key: `${theme.id}#tiles${i}`, subject: "tiles", title: `Little ${theme.label.toLowerCase()}`, draw: (w, h) => tilesPage(createRng(s), w, h, set) };
  });
}

const ORNATE_NAME = { mandala: "Mandala", bouquet: "Bouquet", garden: "Flower garden", wreath: "Flower wreath", pattern: "Pattern", quilt: "Quilt", portrait: "Animal in a wreath", halo: "Animal mandala" };

function ornatePages(kinds: NonNullable<Theme["ornate"]>, style: ColoringStyle, rng: Rng, n: number, critters: string[] = []): Entry[] {
  const { detail } = STYLES[style];
  const start = randInt(rng, 0, PATTERN_COUNT - 1);
  const animals = shuffle(rng, critters.filter((k) => k in CRITTERS));
  let p = 0;
  let a = 0;
  return Array.from({ length: n }, (_, i): Entry => {
    const kind = kinds[i % kinds.length];
    const s = randInt(rng, 1, 2 ** 30);
    // Vary how intricate neighbouring pages are.
    const d = Math.max(0, Math.min(1, detail + ((i % 5) - 2) * 0.09));
    const no = start + p;
    if (kind === "pattern") p++;
    const animal = animals.length ? animals[a % animals.length] : "";
    if (kind === "portrait" || kind === "halo") a++;
    const draw = (w: number, h: number): Art => {
      const r = createRng(s);
      switch (kind) {
        case "mandala":
          return mandalaPage(r, w, h, d);
        case "bouquet":
          return bouquetPage(r, w, h, d);
        case "garden":
          return gardenPage(r, w, h, d);
        case "wreath":
          return wreathPage(r, w, h, d);
        case "pattern":
          return patternNo(no, r, w, h, d);
        case "quilt":
          return quiltPage(r, w, h, d);
        case "portrait":
          return wreathPage(r, w, h, d, portrait(CRITTERS[animal], r));
        case "halo":
          return haloPage(r, w, h, d, portrait(CRITTERS[animal], r));
      }
    };
    return { key: `${kind}${i}`, subject: `${kind}${animal && (kind === "portrait" || kind === "halo") ? animal : ""}`, title: animal && (kind === "portrait" || kind === "halo") ? `${CRITTERS[animal].name} ${kind === "halo" ? "mandala" : "in a wreath"}` : ORNATE_NAME[kind], draw };
  });
}

/** Grown-up pages about a subject: it sits in a mandala, a wreath, or a frame set in flowers or a pattern, with a few pages of pure ornament between. */
function fancyPages(theme: Theme, rng: Rng): Entry[] {
  const animals = theme.critters ?? [];
  const every = [...animals, ...(theme.objects ?? [])];
  const seed = () => randInt(rng, 1, 2 ** 30);
  const start = randInt(rng, 0, PATTERN_COUNT - 1);
  const sets = ["halo", "garden", "wreath", "pattern"] as const;
  const out: Entry[] = [];
  for (let round = 0; round < sets.length; round++) {
    shuffle(rng, every).forEach((key, i) => {
      const s = seed();
      const how = sets[(i + round) % sets.length];
      const name = subjectOf(key).name;
      const looks = looksOf(key);
      const face = animals.includes(key) && (how === "halo" || how === "wreath");
      const draw = (): Shape[] => (face ? paint(portrait(CRITTERS[key], createRng(s)), key) : looks[round % looks.length].draw());
      const page = (w: number, h: number): Art => {
        const r = createRng(s);
        const d = STYLES.detailed.detail;
        if (how === "halo") return haloPage(r, w, h, d, draw());
        if (how === "wreath") return wreathPage(r, w, h, d, draw());
        return framedPage(r, how === "garden" ? gardenPage(r, w, h, d) : patternNo(start + i + round * 5, r, w, h, d), draw());
      };
      out.push({ key: `${key}#${how}${round}`, subject: key, title: `${name} ${{ halo: "mandala", garden: "among flowers", wreath: "in a wreath", pattern: "on a pattern" }[how]}`, draw: page });
    });
  }
  const between = ornatePages(["garden", "mandala", "pattern", "bouquet"], "detailed", rng, Math.min(24, Math.ceil(out.length / 4)));
  return [...out.slice(0, 80), ...between].map((_, i) => (i % 5 === 4 && between[(i - 4) / 5] ? between[(i - 4) / 5] : out[i - Math.min(between.length, Math.floor((i + 1) / 5))])).filter(Boolean);
}

/** Most ornamental pages worth putting in one book: each is unique, but they share a style. */
const ORNATE_MAX = 60;

function entriesFor(themes: Theme[], style: ColoringStyle, rng: Rng): Entry[] {
  const lists = themes.map((t): Entry[] => {
    if (t.ornate) return ornatePages(style === "simple" ? ["mandala"] : t.ornate, style, rng, Math.round(ORNATE_MAX / themes.length));
    if (style === "detailed") return fancyPages(t, rng);
    return [...subjectPages(t, style, rng), ...(style === "simple" ? [] : groupPages(t, style, rng, 6))];
  });
  // Interleave themes so a two-theme book mixes them throughout.
  const out: Entry[] = [];
  const mixed = lists.map((l, i) => (themes[i].ornate || style === "detailed" ? l : spread(shuffle(rng, l))));
  for (let i = 0; mixed.some((l) => i < l.length); i++) for (const l of mixed) if (i < l.length) out.push(l[i]);
  const seen = new Set<string>();
  return out.filter((e) => !seen.has(e.key) && seen.add(e.key));
}

/** Reorder so each subject comes round as seldom as possible, with every subject shown once before any returns. */
function spread(entries: Entry[]): Entry[] {
  const bySubject = new Map<string, Entry[]>();
  for (const e of entries) bySubject.set(e.subject, [...(bySubject.get(e.subject) ?? []), e]);
  const rows = [...bySubject.values()];
  const out: Entry[] = [];
  for (let round = 0; rows.some((r) => round < r.length); round++) {
    const turn = rows.filter((r) => round < r.length).map((r) => r[round]);
    // Don't open a round with what closed the last one.
    if (out.length && turn.length > 1 && turn[0].subject === out[out.length - 1].subject) turn.push(turn.shift()!);
    out.push(...turn);
  }
  return out;
}

/** How many different drawings these themes can fill in a style. */
export function capacity(themes: Theme[], style: ColoringStyle): number {
  return entriesFor(themes, style, createRng(1)).length;
}

/** `count` different drawings for a book, in order, opening with the `star` if it names one. Never repeats one: asks for more than there are return what there is. */
export function planDrawings(themes: Theme[], style: ColoringStyle, count: number, seed: number, star?: string): Plan[] {
  const all = entriesFor(themes, style, createRng(seed));
  const at = star ? all.findIndex((e) => e.subject === star) : -1;
  if (at > 0) all.unshift(...all.splice(at, 1));
  return all.slice(0, count);
}
