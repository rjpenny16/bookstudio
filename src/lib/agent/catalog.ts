import type { GenreId } from "@/lib/cover/genres";
import type { GeneratorConfig } from "@/lib/generators/pages";

/**
 * The books BookStudio makes from start to finish, as a shopper would name
 * them. Each has ideas that are ready to build (the drawings, words or
 * puzzles for them are built in) and a sample cover and page to show.
 */

export type CatalogGroup = "coloring" | "kids" | "puzzles" | "writing";

export const CATALOG_GROUPS: { id: CatalogGroup; label: string }[] = [
  { id: "coloring", label: "Coloring books" },
  { id: "kids", label: "Kids' activity books" },
  { id: "puzzles", label: "Puzzle books" },
  { id: "writing", label: "Journals, planners and logs" },
];

export interface Idea {
  topic: string;
  audience: string;
}

export interface CatalogEntry {
  id: string;
  group: CatalogGroup;
  name: string;
  /** How it reads in "Make …". */
  phrase: string;
  blurb: string;
  /** Says the topic already names this kind of book. */
  match: RegExp;
  /** Put around a topic that doesn't ("sharks" becomes "sharks coloring book", or "how to draw sharks"). */
  wrap: [before: string, after: string];
  /** Joins the topic on in "Make a log book to log fishing". */
  link: string;
  /** Who it is for when nobody says. */
  audience: string;
  ideas: Idea[];
  sample: {
    title: string;
    subtitle: string;
    template: string;
    palette: string;
    genre: GenreId;
    badge?: string;
    themes?: string[];
    detailed?: boolean;
    page: GeneratorConfig;
    /** A puzzle for the cover, when the page isn't one that shows well there. */
    coverPuzzle?: GeneratorConfig;
  };
}

const kids = (topic: string, ages = "kids ages 4-8"): Idea => ({ topic, audience: ages });
const grown = (topic: string, audience = "adults"): Idea => ({ topic, audience });

const CLUES = [
  { answer: "whisk", clue: "Beats eggs by hand" },
  { answer: "oven", clue: "Where the bread bakes" },
  { answer: "ladle", clue: "Long spoon for soup" },
  { answer: "apron", clue: "Keeps flour off your clothes" },
  { answer: "kettle", clue: "It whistles when the water boils" },
  { answer: "grater", clue: "Turns a block of cheese to shreds" },
  { answer: "teapot", clue: "Short and stout, with a spout" },
  { answer: "skillet", clue: "Flat pan for frying" },
];
const WORDS = ["dolphin", "turtle", "coral", "whale", "shark", "octopus", "seal", "crab", "squid", "tuna"];

export const CATALOG: CatalogEntry[] = [
  {
    id: "kids-coloring",
    group: "coloring",
    name: "Kids' coloring book",
    phrase: "a kids' coloring book",
    blurb: "Big, friendly pictures, one to a sheet",
    match: /colou?ring/i,
    wrap: ["", "coloring book"],
    link: "about",
    audience: "kids ages 4-8",
    ideas: ["dinosaur", "ocean animals", "unicorn", "trucks and diggers", "farm animals", "outer space", "safari animals", "kittens and cats"].map((t) => kids(`${t} coloring book`)),
    sample: { title: "Big Dinosaur Coloring Book", subtitle: "Kids Ages 4 to 8", badge: "40 drawings", template: "storybook", palette: "lagoon", genre: "kids-coloring", themes: ["dinosaurs"], page: { kind: "coloring-pages", themes: ["dinosaurs"], style: "kids", count: 1, blankBacks: false, seed: 4 } },
  },
  {
    id: "bold-easy",
    group: "coloring",
    name: "Bold and easy coloring book",
    phrase: "a bold and easy coloring book",
    blurb: "Thick lines and roomy shapes for teens and adults",
    match: /colou?ring/i,
    wrap: ["bold and easy", "coloring book"],
    link: "about",
    audience: "adults and teens",
    ideas: ["cozy moments", "cute food", "woodland animals", "puppies and dogs", "autumn", "winter animals", "garden friends"].map((t) => grown(`bold and easy ${t} coloring book`, "adults and teens")),
    sample: { title: "Cozy Moments", subtitle: "Bold and Easy Coloring Book", badge: "50 drawings", template: "half-colored", palette: "lavender", genre: "coloring", themes: ["cozy"], page: { kind: "coloring-pages", themes: ["cozy"], style: "bold", count: 1, blankBacks: false, seed: 2 } },
  },
  {
    id: "detailed-coloring",
    group: "coloring",
    name: "Detailed coloring book",
    phrase: "a detailed coloring book",
    blurb: "Mandalas, flowers and patterns to get lost in",
    match: /colou?ring|mandala/i,
    wrap: ["", "coloring book"],
    link: "about",
    audience: "adults",
    ideas: ["mandala", "flowers", "relaxing patterns", "mandala and flowers"].map((t) => grown(`${t} coloring book`)),
    sample: { title: "Midnight Mandalas", subtitle: "Relaxing Coloring for Adults", badge: "50 designs", template: "centerpiece", palette: "plum", genre: "coloring", themes: ["mandalas"], detailed: true, page: { kind: "coloring-pages", themes: ["mandalas"], style: "detailed", count: 1, blankBacks: false, seed: 3 } },
  },
  {
    id: "color-by-number",
    group: "coloring",
    name: "Color by number",
    phrase: "a color by number book",
    blurb: "Pictures with a color key, or with sums to solve",
    match: /colou?r[- ]by[- ]/i,
    wrap: ["", "color by number"],
    link: "about",
    audience: "kids ages 5-8",
    ideas: [kids("farm animals color by number", "kids ages 5-8"), kids("ocean color by number", "kids ages 5-8"), kids("unicorn color by number", "kids ages 5-8"), kids("dinosaur color by addition", "kids ages 6-8"), kids("space color by multiplication", "kids ages 8-10"), kids("Christmas color by number", "kids ages 5-8")],
    sample: { title: "Farm Animals Color by Number", subtitle: "Kids Ages 5 to 8", badge: "40 pictures", template: "stickers", palette: "candy", genre: "kids-coloring", themes: ["farm"], page: { kind: "color-by-number", themes: ["farm"], count: 1, difficulty: "easy", blankBacks: false, seed: 5 } },
  },
  {
    id: "activity",
    group: "kids",
    name: "Activity book",
    phrase: "an activity book",
    blurb: "Mazes, dot to dots, I spy, word searches and coloring",
    match: /activit/i,
    wrap: ["", "activity book"],
    link: "about",
    audience: "kids ages 4-8",
    ideas: ["dinosaur", "ocean animals", "outer space", "unicorn", "trucks and cars", "farm animals"].map((t) => kids(`${t} activity book`)).concat([kids("preschool activity book", "ages 3-5")]),
    sample: { title: "Super Fun Space Activity Book", subtitle: "Mazes, Dot to Dots, I Spy and More", badge: "80 activities", template: "stickers", palette: "grape", genre: "kids-coloring", themes: ["space"], page: { kind: "spot-difference", themes: ["space"], count: 1, difficulty: "easy", solutions: false, seed: 2 } },
  },
  {
    id: "tracing",
    group: "kids",
    name: "Tracing workbook",
    phrase: "a tracing workbook",
    blurb: "Lines, shapes, letters, numbers and first words",
    match: /trac(e|ing)|handwriting|alphabet/i,
    wrap: ["", "tracing workbook"],
    link: "about",
    audience: "preschoolers ages 3-5",
    ideas: ["letter tracing workbook", "number tracing workbook", "alphabet and number tracing workbook", "lines and shapes tracing workbook"].map((t) => kids(t, "preschoolers ages 3-5")),
    sample: { title: "My First Letter Tracing", subtitle: "Preschool Ages 3 to 5", badge: "100 pages", template: "kids-bold", palette: "sky", genre: "kids-coloring", themes: ["animals"], page: { kind: "tracing", what: "letters", themes: ["animals"], count: 1, seed: 1 } },
  },
  {
    id: "dot-to-dot",
    group: "kids",
    name: "Dot to dot",
    phrase: "a dot to dot book",
    blurb: "Join the numbers to finish the picture",
    match: /dot[- ]to[- ]dot|connect the dots/i,
    wrap: ["", "dot to dot"],
    link: "about",
    audience: "kids ages 4-8",
    ideas: ["animal", "dinosaur", "vehicles", "ocean", "Christmas"].map((t) => kids(`${t} dot to dot`)),
    sample: { title: "Animal Dot to Dot", subtitle: "Kids Ages 4 to 8", badge: "60 pictures", template: "storybook", palette: "meadow", genre: "kids-coloring", themes: ["safari"], page: { kind: "dot-to-dot", themes: ["safari"], count: 1, difficulty: "easy", solutions: false, seed: 3 } },
  },
  {
    id: "kids-mazes",
    group: "kids",
    name: "Mazes for kids",
    phrase: "a book of mazes",
    blurb: "Easy to tricky, with every solution at the back",
    match: /maze/i,
    wrap: ["", "mazes"],
    link: "that are",
    audience: "kids ages 6-9",
    ideas: [kids("fun mazes", "kids ages 4-6"), kids("mazes", "kids ages 6-9"), kids("tricky mazes", "kids ages 8-12")],
    sample: { title: "Amazing Animal Mazes", subtitle: "Kids Ages 6 to 9", badge: "70 mazes", template: "kids-bold", palette: "berry", genre: "kids-coloring", themes: ["woodland"], page: { kind: "maze", count: 1, difficulty: "easy", solutions: false, seed: 3 } },
  },
  {
    id: "i-spy",
    group: "kids",
    name: "I spy",
    phrase: "an I spy book",
    blurb: "Count what is hiding, for the littlest readers",
    match: /i[- ]spy|look and find/i,
    wrap: ["I spy", ""],
    link: "about",
    audience: "kids ages 2-5",
    ideas: ["farm animals", "things that go", "Christmas", "Halloween", "Easter", "food"].map((t) => kids(`I spy ${t}`, "kids ages 2-5")),
    sample: { title: "I Spy Things That Go", subtitle: "Kids Ages 2 to 5", badge: "40 pages", template: "stickers", palette: "sunny", genre: "kids-coloring", themes: ["vehicles"], page: { kind: "i-spy", themes: ["vehicles"], count: 1, difficulty: "easy", solutions: false, seed: 2 } },
  },
  {
    id: "how-to-draw",
    group: "kids",
    name: "How to draw",
    phrase: "a how to draw book",
    blurb: "Step by step, with room to practice",
    match: /draw/i,
    wrap: ["how to draw", ""],
    link: "about",
    audience: "kids ages 6-10",
    ideas: ["animals", "cute food", "dinosaurs", "unicorns and magic", "cars and trucks"].map((t) => kids(`how to draw ${t}`, "kids ages 6-10")),
    sample: { title: "How to Draw Cute Animals", subtitle: "Step by Step for Kids", badge: "40 drawings", template: "half-colored", palette: "candy", genre: "kids-coloring", themes: ["pets"], page: { kind: "how-to-draw", themes: ["pets"], count: 1, seed: 4 } },
  },
  {
    id: "scissors",
    group: "kids",
    name: "Scissor skills",
    phrase: "a scissor skills book",
    blurb: "Lines, shapes and pictures to cut out",
    match: /scissor|cutting/i,
    wrap: ["", "scissor skills"],
    link: "about",
    audience: "preschoolers ages 3-5",
    ideas: ["animal", "dinosaur", "things that go", "food"].map((t) => kids(`${t} scissor skills`, "preschoolers ages 3-5")),
    sample: { title: "Scissor Skills", subtitle: "Preschool Ages 3 to 5", badge: "50 pages", template: "kids-bold", palette: "lagoon", genre: "kids-coloring", themes: ["bugs"], page: { kind: "scissors", themes: ["bugs"], count: 1, blankBacks: false, seed: 2 } },
  },
  {
    id: "word-search",
    group: "puzzles",
    name: "Word search",
    phrase: "a word search book",
    blurb: "Themed lists, a rising challenge and an answer key",
    match: /word ?(search|find)/i,
    wrap: ["", "word search"],
    link: "about",
    audience: "adults",
    ideas: [grown("large print word search", "seniors"), grown("travel word search"), grown("garden word search", "gardeners"), grown("music word search"), kids("ocean animals word search", "kids ages 6-9"), grown("Christmas word search", "adults and seniors")],
    sample: { title: "Large Print Word Search", subtitle: "100 Relaxing Puzzles for Adults", badge: "100 puzzles", template: "starburst", palette: "royal", genre: "large-print", page: { kind: "word-search", puzzles: [{ title: "Under the Sea", words: WORDS }], size: 12, difficulty: "easy", solutions: false, seed: 3 } },
  },
  {
    id: "sudoku",
    group: "puzzles",
    name: "Sudoku",
    phrase: "a sudoku book",
    blurb: "Every grid has one solution, easy to expert",
    match: /sudoku/i,
    wrap: ["", "sudoku"],
    link: "that is",
    audience: "adults",
    ideas: [grown("large print sudoku", "seniors"), grown("easy sudoku", "beginners"), grown("sudoku puzzles", "adults"), kids("sudoku", "kids ages 8-12")],
    sample: { title: "Large Print Sudoku", subtitle: "Easy to Hard, One Puzzle per Page", badge: "120 puzzles", template: "puzzle", palette: "ocean", genre: "puzzle", page: { kind: "sudoku", count: 1, difficulty: "easy", perPage: 1, solutions: false, seed: 3 } },
  },
  {
    id: "crossword",
    group: "puzzles",
    name: "Crosswords",
    phrase: "a crossword book",
    blurb: "Clear clues, clean grids and an answer key",
    match: /crossword/i,
    wrap: ["", "crosswords"],
    link: "about",
    audience: "adults",
    ideas: [grown("easy large print crosswords", "seniors"), grown("travel crosswords"), grown("food and cooking crosswords"), kids("animal crosswords", "kids ages 8-12")],
    sample: { title: "Easy Crosswords", subtitle: "A Relaxing Collection for Adults", badge: "80 puzzles", template: "puzzle", palette: "newsprint", genre: "puzzle", page: { kind: "crossword", puzzles: [{ title: "In the Kitchen", entries: CLUES }], size: 13, difficulty: "easy", solutions: false, seed: 9 } },
  },
  {
    id: "variety",
    group: "puzzles",
    name: "Puzzle variety book",
    phrase: "a puzzle variety book",
    blurb: "Word searches, sudoku, crosswords, codes and mazes",
    match: /puzzle|brain/i,
    wrap: ["", "puzzle book"],
    link: "with",
    audience: "adults",
    ideas: [grown("large print puzzle book", "seniors"), grown("brain games puzzle book"), kids("mazes and word puzzles", "kids ages 6-9"), grown("cryptogram puzzles")],
    sample: { title: "The Big Book of Brain Games", subtitle: "Six Kinds of Puzzle for Adults", badge: "120 puzzles", template: "color-blocks", palette: "midnight", genre: "puzzle", page: { kind: "maze", count: 1, difficulty: "hard", solutions: false, seed: 5 }, coverPuzzle: { kind: "sudoku", count: 1, difficulty: "easy", perPage: 1, solutions: false, seed: 5 } },
  },
  {
    id: "mystery",
    group: "puzzles",
    name: "Murder mystery",
    phrase: "a murder mystery",
    blurb: "A story whose clues are hidden in the puzzles",
    match: /myster|detective|whodunn?it/i,
    wrap: ["cozy murder mystery", ""],
    link: "set",
    audience: "adults",
    ideas: [grown("cozy murder mystery at a country manor"), grown("cozy murder mystery at a seaside hotel"), grown("cozy murder mystery on a train")],
    sample: { title: "Death at Ravenscroft Manor", subtitle: "A Murder Mystery Puzzle Book", template: "framed", palette: "charcoal", genre: "mystery", page: { kind: "story", title: "The Last Guest", kicker: "Chapter 1", body: "Rain had been falling on Ravenscroft Manor since noon, and by nobody's account had it improved the mood of the house. The clock in the hall struck nine. Somewhere above it, a door closed very softly.\n\nInspector Hale set down a wet umbrella and looked at the six people waiting by the fire. Every one of them was quite sure of where they had been at half past eight. That, Hale thought, was the first thing wrong with the evening.\n\nOn the table lay a folded note, a key with no label, and a page of letters that made no sense at all. Not yet.", pages: 1 } },
  },
  {
    id: "journal",
    group: "writing",
    name: "Guided journal",
    phrase: "a guided journal",
    blurb: "A prompt on every page, with lines to answer",
    match: /journal|diary|prompts/i,
    wrap: ["", "journal"],
    link: "about",
    audience: "adults",
    ideas: [grown("gratitude journal for nurses", "nurses and healthcare workers"), grown("self care journal", "women"), grown("dad's memories journal", "fathers and grandfathers"), grown("gratitude journal", "teens")],
    sample: { title: "One Good Thing a Day", subtitle: "A Gratitude Journal", template: "botanical", palette: "linen", genre: "wellness", page: { kind: "gratitude", count: 1 } },
  },
  {
    id: "planner",
    group: "writing",
    name: "Planner",
    phrase: "a planner",
    blurb: "Months, weeks, days and habit trackers",
    match: /planner|organi[sz]er|agenda/i,
    wrap: ["", "planner"],
    link: "about",
    audience: "busy adults",
    ideas: [grown("undated weekly planner", "busy adults"), grown("teacher planner", "teachers"), grown("wedding planner", "couples"), grown("student planner", "college students")],
    sample: { title: "The Undated Planner", subtitle: "Start Any Week You Like", template: "band", palette: "terracotta", genre: "planner", page: { kind: "weekly-spread", count: 1, startDate: "" } },
  },
  {
    id: "log-book",
    group: "writing",
    name: "Log book",
    phrase: "a log book",
    blurb: "Neat tables with the right columns for the job",
    match: /\blog|tracker|record/i,
    wrap: ["", "log book"],
    link: "to log",
    audience: "adults",
    ideas: [grown("fishing log book", "anglers"), grown("vehicle maintenance log book", "car owners"), grown("blood pressure log book", "adults and seniors"), grown("bird watching log book", "birders"), grown("password log book", "adults and seniors")],
    sample: { title: "Fishing Log Book", subtitle: "Every Catch, Spot and Season", template: "label", palette: "forest", genre: "log-book", page: { kind: "log", count: 1, title: "Fishing Log", columns: ["Date", "Place", "Catch", "Bait"], rows: 22 } },
  },
  {
    id: "notebook",
    group: "writing",
    name: "Notebook",
    phrase: "a notebook",
    blurb: "Lined, dotted or graph paper",
    match: /notebook|sketch ?book|graph paper|dot grid|composition/i,
    wrap: ["", "notebook"],
    link: "with",
    audience: "adults",
    ideas: [grown("lined notebook", "writers"), grown("dot grid notebook", "journalers"), grown("graph paper notebook", "students")],
    sample: { title: "Graph Paper Notebook", subtitle: "120 Pages for Plans and Sketches", template: "geometric", palette: "sage", genre: "journal", page: { kind: "graph", count: 1, spacingIn: 0.25, majorEvery: 4 } },
  },
];

export const catalogEntry = (id: string): CatalogEntry | undefined => CATALOG.find((e) => e.id === id);

/** Subjects said in the plural that go in front of a kind in the singular: "about unicorns", but "unicorn coloring book". */
const SINGULAR: Record<string, string> = { dinosaurs: "dinosaur", unicorns: "unicorn", animals: "animal", mandalas: "mandala", weddings: "wedding", letters: "letter", numbers: "number", "lined pages": "lined" };
const PLURAL = Object.fromEntries(Object.entries(SINGULAR).map(([many, one]) => [one, many]));

/** A topic without the words for its kind, as it reads in "Make a kids' coloring book about ...". */
export function subjectOf(entry: CatalogEntry, topic: string): string {
  const [before, after] = entry.wrap;
  const t = topic.slice(topic.startsWith(`${before} `) ? before.length + 1 : 0, after && topic.endsWith(` ${after}`) ? -after.length - 1 : undefined);
  return before ? t : (PLURAL[t] ?? t);
}

/** The topic to build: what was typed, with the kind of book added when it doesn't say ("sharks" for mazes becomes "sharks mazes"). */
export function topicFor(entry: CatalogEntry | undefined, topic: string): string {
  const t = topic.trim().replace(/\s+/g, " ");
  if (!entry || !t) return t;
  const idea = entry.ideas.find((i) => subjectOf(entry, i.topic).toLowerCase() === t.toLowerCase());
  if (idea) return idea.topic;
  if (entry.match.test(t)) return t;
  const [before, after] = entry.wrap;
  return before ? [before, t, after].filter(Boolean).join(" ") : `${SINGULAR[t.toLowerCase()] ?? t} ${after}`;
}

/** Words that name a kind of book, the most telling first: "murder mystery puzzle book" is a mystery. */
const NAMED: [string, RegExp][] = [
  ["mystery", /\b(murder|myster(y|ies)|detective|whodunn?it)\b/i],
  ["color-by-number", /\bcolou?r[- ]by[- ]/i],
  ["dot-to-dot", /\bdot[- ]to[- ]dots?\b|\bconnect the dots\b/i],
  ["i-spy", /\bi[- ]spy\b|\blook and find\b/i],
  ["scissors", /\bscissors?\b|\bcutting practice\b/i],
  ["how-to-draw", /\b(how|learn) to draw\b/i],
  ["tracing", /\b(trace|tracing|handwriting|alphabet)\b/i],
  ["activity", /\b(activity|activities)\b/i],
  ["word-search", /\bword ?(search(es)?|find)\b/i],
  ["sudoku", /\bsudokus?\b/i],
  ["crossword", /\bcross ?words?\b/i],
  ["kids-mazes", /\bmazes?\b/i],
  ["bold-easy", /\bbold (and|&) easy\b/i],
  ["detailed-coloring", /\bmandalas?\b/i],
  ["planner", /\b(planner|organi[sz]er|agenda)\b/i],
  ["log-book", /\b(log ?books?|logs?|tracker|record book)\b/i],
  ["notebook", /\b(notebook|sketch ?book|graph paper|dot grid|composition book)\b/i],
];
/** Words that fit several kinds, so the kind already chosen is kept if it is one of them. */
const NAMED_LOOSELY: [string, RegExp][] = [
  ["kids-coloring", /\bcolou?ring\b/i],
  ["variety", /\b(puzzles?|brain (games?|teasers?)|cryptograms?)\b/i],
  ["journal", /\b(journal|diary|prompts)\b/i],
];

/** The kind of book a topic names itself ("large print sudoku"), or nothing for a bare subject ("sharks"). */
export function kindNamed(topic: string, chosen?: CatalogEntry): CatalogEntry | undefined {
  const find = (list: [string, RegExp][]) => list.find(([, r]) => r.test(topic))?.[0];
  const id = find(NAMED);
  if (id) return catalogEntry(id);
  const loose = find(NAMED_LOOSELY);
  return loose ? (chosen?.match.test(topic) ? chosen : catalogEntry(loose)) : undefined;
}
