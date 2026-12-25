import { isActivity } from "@/lib/generators/activities";
import { normalizeAnswer, type Crossword } from "@/lib/generators/crossword";
import { crosswordsOf, numberSearchLists, pieceCount, puzzleCount, type GeneratorConfig } from "@/lib/generators/pages";
import { generateSudoku } from "@/lib/generators/sudoku";
import { DIGITS, generateWordSearch } from "@/lib/generators/wordsearch";
import type { Project } from "@/lib/schema/project";
import type { CoverMotif } from "./motif";

const NOUN: Record<string, [string, string]> = {
  "journal-prompts": ["prompt page", "prompt pages"],
  lined: ["lined page", "lined pages"],
  gratitude: ["gratitude page", "gratitude pages"],
  "daily-planner": ["daily planner page", "daily planner pages"],
  "weekly-spread": ["weekly planner page", "weekly planner pages"],
  "monthly-calendar": ["monthly calendar", "monthly calendars"],
  "habit-tracker": ["habit tracker", "habit trackers"],
  log: ["log page", "log pages"],
  "dot-grid": ["dot grid page", "dot grid pages"],
  graph: ["graph paper page", "graph paper pages"],
  sudoku: ["sudoku puzzle", "sudoku puzzles"],
  "word-search": ["word search", "word searches"],
  "number-search": ["number search", "number searches"],
  maze: ["maze", "mazes"],
  "word-scramble": ["word scramble", "word scrambles"],
  cryptogram: ["cryptogram", "cryptograms"],
  crossword: ["crossword", "crosswords"],
  coloring: ["coloring page", "coloring pages"],
  "coloring-pages": ["coloring page", "coloring pages"],
  "color-by-number": ["color by number picture", "color by number pictures"],
  "dot-to-dot": ["dot to dot", "dot to dots"],
  "i-spy": ["I spy page", "I spy pages"],
  "spot-difference": ["spot the difference puzzle", "spot the difference puzzles"],
  "shadow-match": ["shadow matching page", "shadow matching pages"],
  "how-to-draw": ["step-by-step drawing", "step-by-step drawings"],
  tracing: ["tracing page", "tracing pages"],
  scissors: ["cutting page", "cutting pages"],
};

/** Page kinds that aren't content worth listing or showing on the back. */
export const NOT_CONTENT = new Set(["section-divider", "title-page", "belongs-to", "table-of-contents", "blank", "text-page", "color-test", "sketch-page"]);

/** Short "What's inside" bullets for the back cover, built from the interior's sections. */
export function whatsInside(project: Project, max = 5): string[] {
  const pages = project.interior.pages;
  const items: string[] = [];
  let answerKeys = false;
  for (const s of project.interior.sections) {
    const kind = s.config.kind;
    if (s.role === "front" || NOT_CONTENT.has(kind)) continue;
    if ("part" in s.config && s.config.part === "solutions") {
      answerKeys = true;
      continue;
    }
    if (s.role === "back" && !NOUN[kind]) continue;
    const n = puzzleCount(s.config) || (isActivity(s.config) ? pieceCount(s.config) : 0) || pages.filter((p) => p.sectionId === s.id).length;
    if (!n || !NOUN[kind] || (s.role === "back" && n < 6)) continue;
    const noun = NOUN[kind][n === 1 ? 0 : 1];
    const d = "difficulty" in s.config ? s.config.difficulty : undefined;
    const level = d && !s.label.toLowerCase().includes(d) ? ` (${d})` : "";
    items.push(s.role === "back" ? `${n} ${noun} for notes` : `${s.label}: ${n} ${noun}${level}`);
  }
  // Pages added by hand (outside any section) are summarized by page type.
  const sectionIds = new Set(project.interior.sections.map((s) => s.id));
  const kinds = new Map<string, number>();
  for (const p of pages) {
    const k = p.generator?.kind;
    if (k && NOUN[k] && !(p.sectionId && sectionIds.has(p.sectionId))) kinds.set(k, (kinds.get(k) ?? 0) + 1);
  }
  for (const [k, c] of kinds) items.push(`${c} ${NOUN[k][c === 1 ? 0 : 1]}`);
  const out = items.slice(0, answerKeys ? max - 1 : max);
  if (answerKeys) out.push("Answer keys at the back");
  const single = project.interior.sections.some((s) => "blankBacks" in s.config && s.config.blankBacks && s.config.kind !== "scissors");
  if (single && out.length < max) out.push("Single-sided pages, so colors don't show through");
  return out;
}

/** Volume number from the series field ("Brain Teasers, Book 2", "Vol. 3"). */
export function seriesVolume(series: string): string | undefined {
  return /(?:vol(?:ume)?\.?|book|no\.?|#|part)\s*(\d{1,3})\b/i.exec(series)?.[1];
}

/** Series name without the volume part: "Brain Breaks, Book 2" -> "Brain Breaks". */
export function seriesName(series: string): string {
  return series.replace(/[,:\-–—\s]*(?:vol(?:ume)?\.?|book|no\.?|#|part)\s*\d{1,3}\b.*$/i, "").trim();
}

/**
 * Default badge for templates that have one: how many drawings, activities or
 * puzzles are inside, "Large print" when the title says so, else nothing.
 */
export function coverBadge(project: Project): string {
  const body = project.interior.sections.filter((s) => s.role === "body" && !("part" in s.config && s.config.part === "solutions"));
  const made = body.filter((s) => isActivity(s.config));
  if (made.length) {
    const n = body.reduce((k, s) => k + (NOT_CONTENT.has(s.config.kind) ? 0 : pieceCount(s.config)), 0);
    const drawings = made.length === body.length && made.every((s) => s.config.kind === "coloring-pages");
    if (n >= 10) return `${n} ${drawings ? (made.some((s) => "style" in s.config && s.config.style === "detailed") ? "designs" : "drawings") : made.length === body.length && made.every((s) => s.config.kind === "color-by-number") ? "pictures" : "activities"}`;
  }
  const puzzles = project.interior.sections.reduce((n, s) => n + (s.role === "body" && !("part" in s.config && s.config.part === "solutions") ? puzzleCount(s.config) : 0), 0);
  if (puzzles >= 10) return `${puzzles} puzzles`;
  if (/large[\s-]print/i.test(`${project.metadata.title} ${project.metadata.subtitle}`)) return "Large print";
  return "";
}

/** The fullest 9 x 9 corner of a crossword, with its longest answer filled in (never one a story keeps secret). */
function crosswordMotif(cw: Crossword, secret?: string): CoverMotif {
  const N = 9;
  const used = (r: number, c: number) => cw.grid[r]?.[c] != null;
  // Small grids sit in the middle of the window; larger ones are searched for their busiest part.
  const starts = (n: number) => (n <= N ? [-Math.floor((N - n) / 2)] : Array.from({ length: n - N + 1 }, (_, i) => i));
  const at = Array.from({ length: N * N }, (_, i) => [Math.floor(i / N), i % N] as const);
  let best = { r: 0, c: 0, count: -1 };
  for (const r of starts(cw.rows))
    for (const c of starts(cw.cols)) {
      const count = at.filter(([y, x]) => used(r + y, c + x)).length;
      if (count > best.count) best = { r, c, count };
    }
  const inWindow = (y: number, x: number) => y >= 0 && y < N && x >= 0 && x < N && used(best.r + y, best.c + x);
  // A square whose neighbours all fall outside the window would float on its own, so it is left out.
  const squares = at.map(([y, x]) => (inWindow(y, x) && (inWindow(y - 1, x) || inWindow(y + 1, x) || inWindow(y, x - 1) || inWindow(y, x + 1)) ? 0 : null) as number | null);
  const cells = at.map(() => "");
  const index = (r: number, c: number) => (r >= best.r && r < best.r + N && c >= best.c && c < best.c + N ? (r - best.r) * N + c - best.c : -1);
  const path = (w: Crossword["words"][number]) => [...w.answer].map((_, k) => (w.dir === "across" ? index(w.row, w.col + k) : index(w.row + k, w.col)));
  for (const w of cw.words) if (path(w)[0] >= 0 && squares[path(w)[0]] !== null) squares[path(w)[0]] = w.number;
  const shown = cw.words.filter((w) => w.answer !== secret && path(w).every((i) => i >= 0)).sort((a, b) => b.answer.length - a.answer.length || (a.dir === b.dir ? 0 : a.dir === "across" ? -1 : 1))[0];
  if (shown) path(shown).forEach((i, k) => (cells[i] = shown.answer[k]));
  return { kind: "letters", blocks: false, cells, squares };
}

/**
 * The first puzzle of a sudoku, word-search, number-search or crossword
 * section, regenerated from its seed so it is exactly the puzzle on that page.
 */
export function configMotif(c: GeneratorConfig): CoverMotif | undefined {
  if ("part" in c && c.part === "solutions") return undefined;
  if (c.kind === "sudoku") return { kind: "digits", blocks: true, cells: generateSudoku(c.seed, c.difficulty).puzzle.map((v) => (v ? String(v) : "")) };
  if (c.kind === "crossword") {
    const first = crosswordsOf({ ...c, puzzles: c.puzzles.slice(0, 1) })[0];
    if (first) return crosswordMotif(first.cw, first.key && normalizeAnswer(first.key));
  }
  const list = c.kind === "word-search" ? c.puzzles[0]?.words : c.kind === "number-search" ? numberSearchLists(c)[0]?.words : undefined;
  if ((c.kind === "word-search" || c.kind === "number-search") && list) {
    const ws = generateWordSearch(list, c.size, c.difficulty, c.seed, c.kind === "number-search" ? DIGITS : undefined);
    // The top-left 9 x 9 of the grid.
    return { kind: c.kind === "number-search" ? "digits" : "letters", blocks: false, cells: ws.grid.slice(0, 9).flatMap((row) => row.slice(0, 9)) };
  }
  return undefined;
}

/** The cover motif for a puzzle book: the first of its puzzles that can be shown as a grid. */
export function coverMotif(project: Project): CoverMotif | undefined {
  for (const s of project.interior.sections) {
    const motif = configMotif(s.config);
    if (motif) return motif;
  }
  return undefined;
}

/** A stable number from the project id, so each book's decoration is its own and stays put across rebuilds. */
export function coverSeed(project: Project): number {
  let h = 2166136261;
  for (let i = 0; i < project.id.length; i++) h = Math.imul(h ^ project.id.charCodeAt(i), 16777619);
  return (h >>> 0) % 100_000;
}
