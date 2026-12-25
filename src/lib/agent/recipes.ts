import type { BlueprintOutput, SectionKind } from "@/lib/ai/tasks";
import { coloringStyleFor, isForLittleOnes, sectionThemes } from "./pictures";

/**
 * Genre recipes: deterministic book plans used offline and whenever a model's
 * plan is unusable. They encode what sells well on KDP for each book type: a
 * how-to page, a difficulty ramp for puzzles, variety for journals.
 */

export interface RecipeInput {
  bookType: string;
  topic: string;
  audience: string;
  notes: string;
}

type Section = BlueprintOutput["sections"][number];
type Difficulty = Section["difficulty"];

const sec = (kind: SectionKind, title: string, sharePercent: number, difficulty: Difficulty = "medium", theme = "", subtitle = ""): Section => ({ kind, title, subtitle, theme, sharePercent, difficulty });

const isKids = (i: RecipeInput) => /\b(kid|kids|child|children|ages? \d|toddler|preschool|boys?|girls?)\b/i.test(`${i.audience} ${i.topic}`);
const isLargePrint = (i: RecipeInput) => /large print|senior|elderly|low vision|grandparent|retire/i.test(`${i.audience} ${i.topic} ${i.notes}`);

/** Kinds with an answer key. */
const ANSWERED: Partial<Record<SectionKind, true>> = { sudoku: true, "word-search": true, "number-search": true, maze: true, "word-scramble": true, cryptogram: true, crossword: true, "dot-to-dot": true, "i-spy": true, "spot-difference": true, "shadow-match": true };

export const PUZZLE_RULES: Partial<Record<SectionKind, string>> = {
  sudoku: "Sudoku: fill every row, column and 3×3 box with the digits 1 to 9, each exactly once. Every puzzle has one solution.",
  "word-search": "Word search: find each listed word in the grid. Words run in straight lines and may share letters.",
  "number-search": "Number search: find each listed number in the grid, reading in a straight line.",
  maze: "Mazes: trace a path from START to FINISH without crossing a wall.",
  "word-scramble": "Word scramble: rearrange the letters to spell a word from the page's theme.",
  cryptogram: "Cryptograms: each letter stands for a different letter. Use the hints and common short words to crack the code.",
  crossword: "Crosswords: read each clue and write the answer in the squares that start at its number, across or down. Crossing answers share letters, so each one you solve helps with the others.",
  "color-by-number": "Color by number: find the number in each space, look it up in the key, and color to match.",
  "dot-to-dot": "Dot to dot: start at 1 and join the dots in order to finish the picture.",
  "i-spy": "I spy: count how many of each little picture you can find, and write the number in its box.",
  "spot-difference": "Spot the difference: circle everything that changed in the second picture.",
  "shadow-match": "Shadow match: draw a line from each picture to its shadow.",
};

/** Every activity a topic can ask for by name, in the order a book should have them. */
const NAMED: Array<{ kind: SectionKind; match: RegExp; titles: [string, string, string] }> = [
  { kind: "tracing", match: /\b(trac(e|ing)|handwriting|alphabet|abc|letters?( and numbers?)?|pen control|pre-?writing|learn to write)\b/, titles: ["Trace the Letters", "Trace the Numbers", "Trace the Shapes"] },
  { kind: "coloring-pages", match: /\bcolou?ring\b/, titles: ["Coloring Pages", "More to Color", "Coloring Pages"] },
  { kind: "color-by-number", match: /\bcolou?r[- ]by[- ](numbers?|addition|math|multiplication|code)\b/, titles: ["Color by Number", "Color by Addition", "Color by Multiplication"] },
  { kind: "dot-to-dot", match: /\b(dot[- ]to[- ]dots?|connect the dots?|join the dots?)\b/, titles: ["Easy Dot to Dots", "Dot to Dots", "Super Dot to Dots"] },
  { kind: "maze", match: /\bmazes?\b/, titles: ["Easy Mazes", "Medium Mazes", "Hard Mazes"] },
  { kind: "i-spy", match: /\b(i[- ]spy|count(ing)?|look and find|seek and find|hidden pictures?)\b/, titles: ["I Spy", "I Spy More", "I Spy Challenge"] },
  { kind: "spot-difference", match: /\b(spot the differences?|find the differences?|differences)\b/, titles: ["Spot the Difference", "Look Closer", "Eagle Eyes"] },
  { kind: "shadow-match", match: /\b(shadows?|matching)\b/, titles: ["Shadow Match", "More Shadows", "Tricky Shadows"] },
  { kind: "how-to-draw", match: /\b(how to draw|learn to draw|draw(ing)?)\b/, titles: ["How to Draw", "How to Draw", "How to Draw"] },
  { kind: "scissors", match: /\b(scissors?|cutting|cut and paste|cut outs?)\b/, titles: ["Scissor Skills", "Scissor Skills", "Scissor Skills"] },
  { kind: "word-search", match: /\b(word ?search(es)?|word ?finds?|word (puzzles?|games?))\b/, titles: ["Warm-Up", "Steady", "Tricky"] },
  { kind: "word-scramble", match: /\b((word )?scrambles?|jumbles?|anagrams?|word (puzzles?|games?))\b/, titles: ["Easy Scrambles", "Harder Scrambles", "Tough Scrambles"] },
  { kind: "crossword", match: /\bcrosswords?\b/, titles: ["Easy Crosswords", "Crosswords", "Hard Crosswords"] },
  { kind: "cryptogram", match: /\b(cryptograms?|ciphers?|secret codes?|code ?breaking)\b/, titles: ["Starter Codes", "Code Breaker", "Master Codes"] },
  { kind: "number-search", match: /\bnumber ?(search(es)?|finds?)\b/, titles: ["Easy", "Medium", "Hard"] },
  { kind: "sudoku", match: /\b(sudokus?|number (puzzles?|games?)|logic)\b/, titles: ["Easy", "Medium", "Hard"] },
];

/** One section per activity when a topic names several ("mazes and word puzzles"), so the book holds everything its title promises. */
function namedSections(i: RecipeInput, kinds: typeof NAMED): Section[] {
  const kids = isKids(i);
  const share = Math.round(100 / kinds.length);
  const NAMES: Partial<Record<SectionKind, string>> = { "word-search": "Word Searches", "word-scramble": "Word Scrambles", crossword: "Crosswords", cryptogram: "Secret Codes", "number-search": "Number Searches", sudoku: "Sudoku", maze: "Mazes", "dot-to-dot": "Dot to Dots", tracing: "Trace the Letters" };
  return kinds.slice(0, 6).map((k) => sec(k.kind, NAMES[k.kind] ?? k.titles[0], share, kids ? "easy" : "medium", i.topic));
}

/** Handwriting books: pen control first, then letters, numbers and shapes, as schools teach them. */
function tracingSections(i: RecipeInput): Section[] {
  const t = i.topic.toLowerCase();
  const theme = i.topic;
  const all = { lines: sec("tracing", "Trace the Lines", 10, "easy", theme), shapes: sec("tracing", "Trace the Shapes", 10, "easy", theme), letters: sec("tracing", "Trace the Letters", 52, "easy", theme), numbers: sec("tracing", "Trace the Numbers", 20, "easy", theme), words: sec("tracing", "Trace the Words", 18, "easy", theme) };
  const only = [/letter|alphabet|abc/.test(t) && all.letters, /number/.test(t) && all.numbers, /shape/.test(t) && all.shapes, /\blines?\b|pen control/.test(t) && all.lines, /words?\b/.test(t) && all.words].filter((s): s is Section => Boolean(s));
  if (only.length === 1 && only[0] === all.numbers) return [all.lines, all.numbers];
  return only.length ? [...(only.includes(all.lines) ? [] : [all.lines]), ...only] : [all.lines, all.shapes, all.letters, all.numbers, all.words];
}

const titleWords = (s: string) => s.replace(/\b(?!(?:and|that|the|of)\b)[a-z]/g, (c) => c.toUpperCase());

/** A section title that names its drawings: "Ocean Animals to Color". */
function coloringSections(i: RecipeInput): Section[] {
  const t = i.topic.toLowerCase();
  const themes = sectionThemes("", i.topic, i.audience);
  if (/colou?r[- ]by[- ]/.test(t)) {
    const hard = /multipl|times table/.test(t);
    const sums = hard || /addition|math|sums|subtraction/.test(t);
    const math = [sec("color-by-number", "Color by Addition", hard ? 40 : 60, "medium", i.topic), ...(hard ? [sec("color-by-number", "Color by Multiplication", 60, "hard" as Difficulty, i.topic)] : [])];
    return sums ? [...(hard ? [] : [sec("color-by-number", "Color by Number", 40, "easy", i.topic)]), ...math] : [sec("color-by-number", "Color by Number", 100, "easy", i.topic)];
  }
  return themes.map((k) => sec("coloring-pages", `${titleWords(k.label)} to Color`.slice(0, 40), Math.round(100 / themes.length), "medium", k.label));
}

/** A mixed activity book: the things parents look for, spread so no two alike sit together. */
function activityMix(i: RecipeInput): Section[] {
  const theme = i.topic;
  if (isForLittleOnes(`${i.audience} ${i.topic}`))
    return [
      sec("tracing", "Trace the Lines", 12, "easy", theme),
      sec("coloring-pages", "Coloring Pages", 24, "easy", theme),
      sec("shadow-match", "Shadow Match", 14, "easy", theme),
      sec("i-spy", "I Spy", 16, "easy", theme),
      sec("dot-to-dot", "Dot to Dots", 20, "easy", theme),
      sec("tracing", "Trace the Shapes", 14, "easy", theme),
    ];
  return [
    sec("maze", "Mazes", 18, "easy", theme),
    sec("dot-to-dot", "Dot to Dots", 20, "medium", theme),
    sec("word-search", "Word Searches", 14, "easy", theme),
    sec("spot-difference", "Spot the Difference", 14, "medium", theme),
    sec("i-spy", "I Spy", 12, "easy", theme),
    sec("coloring-pages", "Coloring Pages", 22, "easy", theme),
  ];
}

const ART_RAMP = ["color-by-number", "dot-to-dot", "i-spy", "spot-difference", "shadow-match"];

function puzzleSections(i: RecipeInput): Section[] {
  const t = i.topic.toLowerCase();
  const kids = isKids(i);
  const theme = i.topic;
  const named = NAMED.filter((k) => k.match.test(t) && (i.bookType === "activity" || PUZZLE_RULES[k.kind]));
  if (i.bookType === "activity") {
    if (named.length && named.every((k) => k.kind === "tracing")) return tracingSections(i);
    // "Coloring and activity book" asks for a mix that has coloring in it, which the mix does.
    if (!named.length || (named.length === 1 && /activit/.test(t))) {
      const mix = activityMix(i);
      const extra = named[0];
      return !extra || mix.some((s) => s.kind === extra.kind) ? mix : [sec(extra.kind, extra.titles[0], 24, "easy", theme), ...mix.slice(0, 5)];
    }
  }
  if (named.length > 1) return namedSections(i, named);
  const only = named[0];
  if (only && (ART_RAMP as SectionKind[]).includes(only.kind))
    return kids ? [sec(only.kind, only.titles[0], 50, "easy", theme), sec(only.kind, only.titles[1], 50, "medium", theme)] : only.titles.map((title, k) => sec(only.kind, title, [30, 40, 30][k], (["easy", "medium", "hard"] as const)[k], theme));
  if (only && (only.kind === "how-to-draw" || only.kind === "scissors" || only.kind === "coloring-pages")) return [sec(only.kind, only.titles[0], 100, "easy", theme)];
  if (/sudoku/.test(t)) {
    if (kids) return [sec("sudoku", "Warm-Up Puzzles", 50, "easy", theme), sec("sudoku", "Challenge Puzzles", 50, "medium", theme)];
    if (/easy|beginner/.test(t)) return [sec("sudoku", "Gentle Start", 40, "easy", theme), sec("sudoku", "Easy", 60, "easy", theme)];
    return [sec("sudoku", "Easy", 25, "easy", theme), sec("sudoku", "Medium", 35, "medium", theme), sec("sudoku", "Hard", 25, "hard", theme), sec("sudoku", "Expert", 15, "expert", theme)];
  }
  if (/word ?search|word ?find/.test(t))
    return kids
      ? [sec("word-search", "Easy Searches", 55, "easy", theme), sec("word-search", "Super Searchers", 45, "medium", theme)]
      : [sec("word-search", "Warm-Up", 30, "easy", theme), sec("word-search", "Steady", 40, "medium", theme), sec("word-search", "Tricky", 30, "hard", theme)];
  if (/maze/.test(t)) return [sec("maze", "Easy Mazes", 35, "easy", theme), sec("maze", "Medium Mazes", 35, "medium", theme), kids ? sec("maze", "Tricky Mazes", 30, "medium", theme) : sec("maze", "Hard Mazes", 30, "hard", theme)];
  if (/crossword/.test(t))
    return kids
      ? [sec("crossword", "Easy Crosswords", 60, "easy", theme), sec("crossword", "Clever Crosswords", 40, "medium", theme)]
      : [sec("crossword", "Easy Crosswords", 30, "easy", theme), sec("crossword", "Crosswords", 40, "medium", theme), sec("crossword", "Hard Crosswords", 30, "hard", theme)];
  if (/cryptogram|cipher|code/.test(t)) return [sec("cryptogram", "Starter Codes", 40, "easy", theme), sec("cryptogram", "Code Breaker", 35, "medium", theme), sec("cryptogram", "Master Codes", 25, "hard", theme)];
  if (/scramble|jumble|anagram/.test(t)) return [sec("word-scramble", "Easy Scrambles", 50, "easy", theme), sec("word-scramble", "Harder Scrambles", 50, "medium", theme)];
  if (/number/.test(t)) return [sec("number-search", "Easy", 35, "easy", theme), sec("number-search", "Medium", 35, "medium", theme), sec("number-search", "Hard", 30, "hard", theme)];
  // Mixed variety book.
  return kids
    ? [sec("word-search", "Word Searches", 35, "easy", theme), sec("maze", "Mazes", 30, "easy", theme), sec("word-scramble", "Word Scrambles", 20, "easy", theme), sec("sudoku", "Number Puzzles", 15, "easy", theme)]
    : [
        sec("word-search", "Word Searches", 25, "medium", theme),
        sec("sudoku", "Sudoku", 20, "medium", theme),
        sec("crossword", "Crosswords", 20, "medium", theme),
        sec("word-scramble", "Word Scrambles", 12, "medium", theme),
        sec("cryptogram", "Cryptograms", 12, "medium", theme),
        sec("maze", "Mazes", 11, "medium", theme),
      ];
}

/** "Bird watching log book" becomes "Bird Watching Log", not "Bird watching log book Log". */
function logLabel(topic: string): string {
  const base = topic.trim().replace(/\s*\b(log ?book|log|journal|record book|tracker)\s*$/i, "").trim() || "Record";
  return `${base.replace(/\b\w/g, (c) => c.toUpperCase())} Log`.slice(0, 40);
}

function lowContentSections(i: RecipeInput): Section[] {
  const t = `${i.topic} ${i.notes}`.toLowerCase();
  const theme = i.topic;
  switch (i.bookType) {
    case "planner":
      return [
        sec("monthly-calendar", "Monthly Overview", 10, "medium", theme),
        sec("weekly-spread", "Weekly Plans", 40, "medium", theme),
        sec("daily-planner", "Daily Pages", 40, "medium", theme),
        sec("habit-tracker", "Habit Trackers", 10, "medium", theme),
      ];
    case "log-book":
      return [sec("log", logLabel(i.topic), 100, "medium", theme)];
    case "journal":
      if (/gratitude|thank/.test(t)) return [sec("gratitude", "Daily Gratitude", 85, "medium", theme), sec("free-write", "Reflections", 15, "medium", theme)];
      return [
        sec("journal-prompts", "Looking Back", 30, "medium", `${theme}: memories and reflection`),
        sec("journal-prompts", "Right Now", 30, "medium", `${theme}: the present moment and gratitude`),
        sec("journal-prompts", "Looking Ahead", 30, "medium", `${theme}: hopes, plans and growth`),
        sec("free-write", "Free Pages", 10, "medium", theme),
      ];
    default:
      if (/dot|bullet/.test(t)) return [sec("dot-grid", "Dot Grid", 100, "medium", theme)];
      if (/graph|grid|math|engineer/.test(t)) return [sec("graph", "Graph Paper", 100, "medium", theme)];
      return [sec("free-write", "Notes", 100, "medium", theme)];
  }
}

function howToUse(i: RecipeInput, sections: Section[]): { title: string; body: string } {
  const kinds = [...new Set(sections.map((s) => s.kind))];
  const rules = kinds.map((k) => PUZZLE_RULES[k]).filter(Boolean) as string[];
  if (i.bookType === "coloring") {
    // Kids get a page with their name on it instead of advice.
    if (isKids(i)) return { title: "", body: "" };
    const bold = coloringStyleFor(`${i.topic} ${i.audience} ${i.notes}`) === "bold";
    return {
      title: "Before You Color",
      body: [
        "There are no rules here. Start on any page, skip around, and leave things unfinished if you like. Every drawing is different, and each one has its own sheet with a blank back, so you can take it out and keep it.",
        bold ? "The lines are bold and the spaces are generous, so markers, gel pens, crayons and pencils all work well." : "Sharp colored pencils and fine-tip pens suit the small spaces. Work from the middle of a design outward and repeat your colors around it for a balanced look.",
        "Using markers? Slip a spare sheet of paper behind the page. There is a color test page at the back of the book for trying things out.",
      ].join("\n\n"),
    };
  }
  if (i.bookType === "activity" && isKids(i))
    return { title: "Hello!", body: ["This book is full of things to do. Start on any page you like. All you need is a pencil and something to color with.", ...(rules.length > 4 ? [] : rules), kinds.some((k) => k in ANSWERED) ? "If you get stuck, the answers are at the back. No peeking until you've had a good try!" : "Take your time, and have fun."].join("\n\n") };
  if (rules.length)
    return {
      title: "How to Play",
      body: [`Welcome! This book is made for ${i.audience || "puzzle lovers"}. The puzzles start gentle and get more challenging as you go, so begin at the front and work your way up.`, ...rules, "Stuck? Every answer is in the Answer Key at the back of the book."].join("\n\n"),
    };
  switch (i.bookType) {
    case "planner":
      return { title: "How to Use This Planner", body: "Start with the monthly overview to note birthdays, deadlines and big goals. Each week, choose your top priorities, then use the daily pages to plan your hours and capture to-dos.\n\nAt the end of each month, fill in the habit tracker and notice what is working. There is no wrong way to use these pages: make them yours." };
    case "log-book":
      return { title: "How to Use This Log", body: "Fill in one row for each entry. Keeping your records in one place makes it easy to spot patterns, look up past details and share accurate information when you need it.\n\nWrite clearly, date every entry, and keep the book somewhere handy." };
    case "journal":
      return { title: "How to Use This Journal", body: `This journal is a quiet place for ${i.audience || "you"} to pause and reflect. Take one page at a time, in any order you like. There are no right or wrong answers.\n\nTry writing at the same time each day, even for five minutes. Small, steady entries add up to something you will be glad to look back on.` };
    default:
      return { title: "", body: "" };
  }
}

function closingLine(i: RecipeInput, sections: Section[]): string {
  if (i.bookType === "coloring") return isKids(i) ? "You finished the whole book! Show someone your favorite page, and tell them how you made it." : "Thank you for choosing this book. We hope it gave you some quiet, colorful hours.";
  if (i.bookType === "activity" && isKids(i)) return "You worked your way through the whole book. Which page was your favorite? Go back and show it to someone.";
  return `Thank you for choosing this book. We hope it brought you ${sections.some((s) => PUZZLE_RULES[s.kind]) ? "many happy hours of puzzling" : "calm, focus and a little joy"}.`;
}

/** A complete blueprint for the given book, without any model call. */
export function recipeBlueprint(i: RecipeInput): BlueprintOutput {
  const puzzleBook = i.bookType === "puzzle" || i.bookType === "activity";
  const sections = i.bookType === "coloring" ? coloringSections(i) : puzzleBook ? puzzleSections(i) : lowContentSections(i);
  return {
    sections,
    largePrint: isLargePrint(i),
    startDate: "",
    logColumns: i.bookType === "log-book" ? ["Date", "Details", "Notes"] : [],
    howToUse: howToUse(i, sections),
    closing: { title: i.bookType === "activity" && isKids(i) ? "You Did It!" : "Thank You", body: closingLine(i, sections) },
  };
}
