import type { SectionKind } from "@/lib/ai/tasks";
import { themesFor, themesIn, themesOf, type ColoringStyle, type Theme } from "@/lib/art/themes";
import { leads, stars } from "@/lib/cover/picture";
import { activityMax, activityOnTheme, ORNAMENTS, type ActivityConfig, type ActivityKind, type TraceSet } from "@/lib/generators/activities";

/**
 * Planning for the picture sections (coloring, dot to dot, tracing and the
 * rest): which drawings a section is about, how fine its lines are, and how
 * many pages it can fill before it would repeat itself.
 */

export const ART_KINDS: ActivityKind[] = ["coloring-pages", "color-by-number", "dot-to-dot", "i-spy", "spot-difference", "shadow-match", "how-to-draw", "tracing", "scissors"];
export const isArtKind = (kind: SectionKind): kind is ActivityKind => (ART_KINDS as string[]).includes(kind);

const KIDS = /\b(kids?|child|children|toddlers?|pre-?school\w*|kindergart\w*|pre-?k|ages? \d|boys?|girls?|babies|baby|tweens?|grade|students?)\b/i;
const LITTLE = /\b(toddlers?|pre-?school\w*|pre-?k|first (coloring|book)|my first)/i;
const ADULTS = /\b(adults?|grown[- ]?ups?|women|men|seniors?|elderly|mom|moms|mothers?|dads?|teens?|teenagers?|nurses?|teachers?)\b/i;

export const isForKids = (text: string): boolean => KIDS.test(text) || (/\bages? \d/i.test(text) && !ADULTS.test(text));
/** Under about five: big shapes, few pieces, thick lines. */
export function isForLittleOnes(text: string): boolean {
  // The oldest reader decides: "ages 4-8" needs more than a preschooler's page.
  const ages = /\bages? (\d{1,2})(?: ?(?:-|to|–|and) ?(\d{1,2}))?/i.exec(text);
  return ages ? Number(ages[2] ?? ages[1]) <= 5 : LITTLE.test(text);
}

/** Line art that suits the reader: thick and simple for little ones, fine and full for adults, "bold and easy" when asked. */
export function coloringStyleFor(text: string): ColoringStyle {
  if (isForLittleOnes(text)) return "simple";
  if (isForKids(text)) return /\b(simple|jumbo|big|easy)\b/i.test(text) ? "simple" : "kids";
  if (/\b(bold|easy|simple|large print|seniors?|elderly|dementia|cozy|cosy|cute|kawaii|beginners?|teens?|tweens?)\b/i.test(text)) return "bold";
  return "detailed";
}

const PLAIN_WORDS = new Set(
  "a an and the of for with to my our your in on at book books coloring colouring color colour colors by number numbers addition subtraction multiplication math activity activities workbook pages page kids kid children child toddler toddlers preschool preschoolers kindergarten boys girls adults adult teens women men seniors ages age year years old big bold easy simple detailed fun super cool cute relaxing calming stress relief large print jumbo first best ultimate amazing dot dots connect maze mazes puzzle puzzles word words search searches scramble scrambles i spy look find spot difference differences shadow shadows match matching how draw drawing learn step trace tracing letter letters alphabet abc handwriting practice line lines shape shapes pen control scissor scissors skill skills cutting cut paste picture pictures game games travel gift gifts set volume vol edition new mixed variety brain"
    .split(" "),
);

/**
 * What a picture book is asked to be about when the drawing library has none
 * of it ("lighthouse"); null when it does, or when no subject is named. The
 * book is still made, with the default drawings, so whoever asked must be told.
 */
export function undrawnSubject(topic: string): string | null {
  if (themesIn(topic).length) return null;
  const words = topic.toLowerCase().replace(/[^a-z\s'-]/g, " ").split(/[\s-]+/).filter((w) => w.length > 1 && !PLAIN_WORDS.has(w));
  return words.length ? words.join(" ") : null;
}

const TRACED = /letter|alphabet|\babc\b|number|shape|word|line/i;

/** What a tracing section traces, from its title ("Trace the Numbers"). */
export function traceSetFor(text: string): TraceSet {
  const t = text.toLowerCase();
  if (/\bletters?\b|alphabet|\babc\b/.test(t)) return "letters";
  if (/\bnumbers?\b|count/.test(t)) return "numbers";
  if (/shape/.test(t)) return "shapes";
  if (/\b(sight )?words?\b/.test(t)) return "words";
  if (/\blines?\b|pen control|pre-?writing|strokes?/.test(t)) return "lines";
  return "letters";
}

/** What a section draws: its own theme first, else the book's topic. */
export function sectionThemes(sectionTheme: string, topic: string, audience: string): Theme[] {
  const own = themesIn(sectionTheme);
  return own.length ? own : themesFor(topic, !isForKids(`${topic} ${audience}`));
}

export interface PictureSpec {
  kind: ActivityKind;
  themes: string[];
  style: ColoringStyle;
  what: TraceSet;
  difficulty: "easy" | "medium" | "hard";
  blankBacks: boolean;
  /** The subject the section opens with. */
  star?: string;
}

export interface PictureSectionInput {
  kind: ActivityKind;
  title: string;
  theme: string;
  difficulty: "easy" | "medium" | "hard";
}

export function pictureSpec(s: PictureSectionInput, book: { bookType: string; topic: string; audience: string; notes: string }): PictureSpec {
  const words = `${book.topic} ${book.audience} ${book.notes}`;
  const little = isForLittleOnes(words);
  const themes = sectionThemes(`${s.theme} ${s.title}`, book.topic, book.audience);
  const star = themes.some((t) => !t.ornate) ? leads(themes, book.topic)[0]?.key : undefined;
  return {
    kind: s.kind,
    themes: themes.map((t) => t.id),
    ...(star ? { star } : {}),
    style: coloringStyleFor(words),
    what: traceSetFor(TRACED.test(s.title) ? s.title : `${s.title} ${s.theme}`),
    difficulty: little ? "easy" : s.difficulty,
    // Markers soak through and scissors cut both sides. Activity books otherwise print on both sides, as shoppers expect.
    blankBacks: s.kind === "scissors" || (book.bookType === "coloring" && (s.kind === "coloring-pages" || s.kind === "color-by-number")),
  };
}

export function pictureConfig(p: PictureSpec, count: number, seed: number): ActivityConfig {
  const { themes, difficulty, blankBacks } = p;
  const star = p.star ? { star: p.star } : {};
  switch (p.kind) {
    case "coloring-pages":
      return { kind: p.kind, themes, ...star, style: p.style, count, blankBacks, seed };
    case "color-by-number":
      return { kind: p.kind, themes, ...star, count, difficulty, blankBacks, seed };
    case "how-to-draw":
      return { kind: p.kind, themes, ...star, count, seed };
    case "tracing":
      return { kind: p.kind, what: p.what, themes, count, seed };
    case "scissors":
      return { kind: p.kind, themes, count, blankBacks, seed };
    default:
      return { kind: p.kind, themes, count, difficulty, solutions: true, seed };
  }
}

/** Pages one item takes, answer keys aside. */
export const pagesEach = (p: PictureSpec): number => (p.kind === "how-to-draw" || p.blankBacks ? 2 : 1);

/** Most pages a section can fill with no drawing twice. */
export const pictureCap = (p: PictureSpec): number => activityMax(pictureConfig(p, 1, 1)) * pagesEach(p);

/** Pages a section can fill before it borrows subjects from other themes. */
export const onThemeCap = (p: PictureSpec): number => activityOnTheme(pictureConfig(p, 1, 1)) * pagesEach(p);

/**
 * Drawings for a book's own pages: title page, dividers, thank-you. Books for
 * children and books of pictures get them, starring who is on the cover;
 * grown-up line art gets ornament instead. Empty for every other book.
 */
export function pagePictures(book: { bookType: string; topic: string; audience: string; notes: string }, sections: PictureSpec[]): string[] {
  const kids = isForKids(`${book.topic} ${book.audience}`);
  if (!sections.length && !(kids && ["puzzle", "activity", "coloring"].includes(book.bookType))) return [];
  if (sections.some((s) => s.style === "detailed") && !kids) return ORNAMENTS;
  const ids = [...new Set(sections.flatMap((s) => s.themes))];
  const themes = (ids.length ? themesOf(ids) : themesFor(book.topic, false)).filter((t) => !t.ornate);
  return stars(themes.length ? themes : themesOf(["animals"]), book.topic).map((s) => s.key);
}

/** Alphabets and number runs only make sense whole: the page counts they can have, smallest first. */
export function wholeRuns(p: PictureSpec): number[] | null {
  if (p.kind !== "tracing") return null;
  return p.what === "letters" ? [26, 52] : p.what === "numbers" ? [10, 20] : null;
}
