import { describe, expect, it } from "vitest";
import { assembleBook, planSections, validateBlueprint } from "@/lib/agent/blueprint";
import { recipeBlueprint } from "@/lib/agent/recipes";
import { inferSetup } from "@/lib/agent/setup";
import { offlineTask } from "@/lib/ai/offline";
import { topicWordLists, WORD_TOPICS } from "@/lib/ai/offlineWords";
import { boundsOf, flatten } from "@/lib/art/path";
import { rasterize, regions, visible } from "@/lib/art/raster";
import { area, box } from "@/lib/art/shapes";
import { cast, castOnTheme, isSubject, planDrawings, subjectsOf, themesOf } from "@/lib/art/themes";
import { thumbnailPages } from "@/lib/cover/artClient";
import { genreOf } from "@/lib/cover/genres";
import { leads } from "@/lib/cover/picture";
import { PALETTES } from "@/lib/cover/templates";
import { estimatePageCount, generatePages, type GeneratorConfig } from "@/lib/generators/pages";
import { interiorStyle } from "@/lib/generators/style";
import { DEFAULT_AUTOPLAN, planNewBook } from "@/lib/kdp/autoplan";
import { interiorGeometry, safeArea } from "@/lib/kdp/geometry";
import { validateListing } from "@/lib/metadata/validate";
import { checkWordList, repeatedPuzzles } from "@/lib/quality/content";
import { elementBounds } from "@/lib/schema/elements";
import { createProject, type SectionInput } from "@/lib/schema/factory";
import type { Page, PathElement, TextElement } from "@/lib/schema/project";
import { contrastRatio } from "@/lib/util/color";

const style = interiorStyle({ genre: "kids-coloring", largePrint: false });
const specFor = (trimId: string) => createProject({ name: "T", bookType: "activity", trimId, paper: "white", ink: "black", bleed: false, author: "A", interior: [] }).spec;
const spec = specFor("8.5x11");
const make = (cfg: GeneratorConfig, s = spec) => generatePages(cfg, { spec: s, style, pageCountHint: 80 });
const configOf = (s: SectionInput): GeneratorConfig => ("config" in s ? (s.config as GeneratorConfig) : (s as GeneratorConfig));
const drawings = (p: Page) => p.elements.filter((e): e is PathElement => e.type === "path" && Boolean((e as PathElement).layers));
const words = (p: Page) => p.elements.filter((e): e is TextElement => e.type === "text").map((e) => e.text);

function book(topic: string, audience: string, pageTarget: number): GeneratorConfig[] {
  const setup = inferSetup(topic, audience);
  const ctx = { bookType: setup.bookType, topic, audience, notes: "" };
  const { blueprint } = validateBlueprint(recipeBlueprint(ctx), ctx);
  const input = { ...ctx, trimId: setup.trimId, pageTarget };
  return assembleBook(blueprint, planSections(blueprint, input), { ...input, title: topic, subtitle: "", author: "A" }).map(configOf);
}

describe("drawings on a book's own pages", () => {
  const cases: GeneratorConfig[] = [
    { kind: "title-page", title: "Outer Space Activity Book", subtitle: "Fun for Kids Ages 4 to 8", author: "A. Author" },
    { kind: "belongs-to" },
    { kind: "text-page", title: "Hello", body: "This book is full of things to do.\n\nStart anywhere." },
    { kind: "section-divider", title: "Mazes", subtitle: "", kicker: "Part 1", detail: "Mazes 1-9", howTo: "Find the way through." } as GeneratorConfig,
  ];

  it.each(cases.map((c) => [c.kind, c] as const))("%s takes a drawing, clear of the words and inside the margins", (_, cfg) => {
    for (const trimId of ["8.5x11", "6x9"]) {
      const s = specFor(trimId);
      expect(drawings(make(cfg, s)[0])).toHaveLength(0);
      for (const picture of ["rocket", "mandala", "bouquet"]) {
        const with_ = { ...cfg, picture } as GeneratorConfig;
        const [page, ...more] = make(with_, s);
        expect(more).toHaveLength(estimatePageCount(cfg) - 1);
        const [art] = drawings(page);
        expect(art, `${trimId} ${picture}`).toBeTruthy();
        const a = elementBounds(art);
        for (const el of page.elements.filter((e) => e.type === "text")) {
          const t = elementBounds(el);
          expect(t.y + t.height <= a.y + 1 || t.y >= a.y + a.height - 1, `${trimId} ${el.name}`).toBe(true);
        }
        const safe = safeArea(interiorGeometry(s, 80), 0);
        expect(a.y + a.height).toBeLessThanOrEqual(safe.y + safe.height + 0.5);
      }
    }
  });

  it("leaves the page plain for a drawing the library doesn't have", () => {
    expect(drawings(make({ kind: "belongs-to", picture: "no-such-thing" })[0])).toHaveLength(0);
  });

  it("leads friends from the theme through each maze, never the same pair twice", () => {
    const pages = make({ kind: "maze", count: 24, difficulty: "easy", solutions: true, seed: 5, themes: ["space"] }).filter((p) => p.generator?.kind === "maze" && drawings(p).length);
    expect(pages).toHaveLength(24);
    const lines = pages.map((p) => words(p).find((t) => t.startsWith("Help the"))!);
    expect(new Set(lines).size).toBe(24);
    const names = subjectsOf(themesOf(["space"])).map((s) => s.name.toLowerCase());
    for (const [i, line] of lines.entries()) {
      const [, a, b] = line.toLowerCase().match(/^help the (.+) find the (.+)\.$/)!;
      expect(a).not.toBe(b);
      expect(names).toContain(a);
      expect(names).toContain(b);
      expect(drawings(pages[i])).toHaveLength(2);
    }
  });

  it("draws the friends in children's books and leaves grown-ups' puzzle books alone", () => {
    const kids = book("Outer space activity book", "Kids ages 4 to 8", 100);
    expect(kids.find((c) => c.kind === "maze")).toMatchObject({ themes: ["space"] });
    expect(kids.filter((c) => "picture" in c && c.picture).length).toBeGreaterThan(5);
    const adults = book("Large print mazes", "Seniors", 100);
    expect(adults.some((c) => "picture" in c)).toBe(false);
    expect(adults.find((c) => c.kind === "maze")).not.toHaveProperty("themes");
    const relaxing = book("Mandala coloring book", "Adults", 100);
    expect(relaxing[0]).toMatchObject({ kind: "title-page", picture: "mandala" });
  });

  it("writes small-letter pages in small letters", () => {
    const pages = make({ kind: "tracing", what: "letters", count: 52, themes: ["animals"], seed: 5 });
    const small = pages.filter((p) => words(p).some((t) => /^Small [a-z]$/.test(t)));
    expect(small).toHaveLength(26);
    for (const p of small) expect(words(p).some((t) => /^[a-z] is (for|at the end of) [a-z ]+$/.test(t)), words(p).join(" | ")).toBe(true);
  });
});

describe("staying on the subject", () => {
  it("opens with the star", () => {
    for (const [theme, star] of [["ocean", "whale"], ["farm", "cow"], ["space", "rocket"]]) {
      expect(isSubject(star)).toBe(true);
      expect(planDrawings(themesOf([theme]), "kids", 20, 3, star)[0].title.toLowerCase()).toContain(star);
      expect(cast(themesOf([theme]), 20, 3, new Set(), star)[0].key.split(":")[0]).toBe(star);
    }
    // Still no picture twice.
    const keys = planDrawings(themesOf(["ocean"]), "kids", 40, 3, "whale").map((p) => p.key);
    expect(new Set(keys).size).toBe(40);
  });

  it("gives a book named for one animal that animal", () => {
    expect(leads(themesOf(["woodland"]), "Fox Coloring Book").map((s) => s.key)).toEqual(["fox"]);
    const ocean = leads(themesOf(["ocean"]), "Ocean Animals");
    expect(ocean).toHaveLength(3);
  });

  it("keeps a mixed book's dot to dots to its own subjects", () => {
    for (const [topic, theme] of [["Outer space activity book", "space"], ["Dinosaur activity book", "dinosaurs"]]) {
      const dots = book(topic, "Kids ages 4 to 8", 100).find((c) => c.kind === "dot-to-dot") as Extract<GeneratorConfig, { kind: "dot-to-dot" }>;
      expect(dots.count).toBeGreaterThanOrEqual(4);
      expect(dots.count).toBeLessThanOrEqual(castOnTheme(themesOf([theme])));
    }
  });

  it("has clean word lists for every subject", () => {
    for (const t of WORD_TOPICS) {
      const lists = Object.entries(t.lists).map(([title, words]) => ({ title, words: words.split(" ") }));
      expect(lists.length, t.id).toBeGreaterThanOrEqual(4);
      for (const l of lists) {
        expect(new Set(l.words).size, l.title).toBe(l.words.length);
        expect(l.words.length, l.title).toBeGreaterThanOrEqual(18);
        expect(l.title.length).toBeLessThanOrEqual(24);
        for (const w of l.words) expect(w, l.title).toMatch(/^[a-z]{3,11}$/);
        expect(checkWordList(l.title, l.words, { maxLength: 12, target: 18 }).map((i) => i.message)).toEqual([]);
      }
      expect(repeatedPuzzles(lists), t.id).toEqual([]);
    }
  });

  it("starts with the subject's own words, then widens without repeating a puzzle", () => {
    const { puzzles } = offlineTask("word-lists", { topic: "Outer space activity book", audience: "Kids", count: 20, wordsPerPuzzle: 10, maxLength: 9 } as never) as { puzzles: { title: string; words: string[] }[] };
    const own = topicWordLists("Outer space activity book").map((l) => l.title);
    expect(puzzles).toHaveLength(20);
    expect(own).toEqual(expect.arrayContaining(puzzles.slice(0, own.length).map((p) => p.title)));
    expect(repeatedPuzzles(puzzles)).toEqual([]);
  });
});

describe("more pictures than a subject has poses", () => {
  const skip = new Set<string>();
  it.each(["dinosaurs", "birds", "space", "farm", "ocean"])("pairs up %s before borrowing from other themes", (id) => {
    const themes = themesOf([id]);
    const own = new Set([...(themes[0].critters ?? []), ...(themes[0].objects ?? [])]);
    const count = castOnTheme(themes, skip);
    expect(count).toBeGreaterThanOrEqual(30);
    const all = cast(themes, count, 7, skip);
    expect(new Set(all.map((s) => s.key)).size).toBe(count);
    for (const s of all) for (const part of s.key.split("+")) expect(own.has(part.split(":")[0]), s.key).toBe(true);
  });
  it("keeps the two of a pair apart, on the same ground", () => {
    const pair = cast(themesOf(["farm"]), castOnTheme(themesOf(["farm"]), skip), 3, skip).find((s) => s.key.includes("+"))!;
    const [a, b] = pair.key.split("+").map((k) => k.split(":")[0]);
    const shapes = pair.draw();
    const bigCount = cast(themesOf(["farm"]), 200, 3, skip).find((s) => s.key === pair.key.split("+")[0])!.draw().length;
    const big = boundsOf(shapes.slice(0, bigCount).flatMap((s) => s.g));
    const small = boundsOf(shapes.slice(bigCount).flatMap((s) => s.g));
    expect(a).not.toBe(b);
    expect(small.x0).toBeGreaterThan(big.x1);
    expect(small.y1).toBeCloseTo(big.y1, 3);
    expect(small.y1 - small.y0).toBeLessThan((big.y1 - big.y0) * 0.6);
  });
  it("names a pair in plain words", () => {
    const names = cast(themesOf(["dinosaurs"]), 35, 1, skip).filter((s) => s.key.includes("+")).map((s) => s.name);
    expect(names.join()).not.toMatch(/t\. rex/);
    expect(names.every((n) => / and /.test(n))).toBe(true);
  });
});

describe("search phrases without an AI key", () => {
  const phrases = (bookType: string, topic: string, audience: string) => {
    const out = offlineTask("listing", { topic, audience, bookType, workingTitle: "", pageCount: 90, trim: "8.5x11", interiorSummary: "40 pages", keywordIdeas: [], angle: "", notes: "" } as never) as { title: string; keywords: string[] };
    return out;
  };
  it.each([
    ["coloring", "Ocean animals coloring book", "Kids ages 4 to 8"],
    ["coloring", "Mandala coloring book", "Adults"],
    ["activity", "Outer space activity book", "Kids ages 4 to 8"],
    ["puzzle", "Large print sudoku puzzles for seniors", "Seniors"],
    ["puzzle", "Word search puzzles about national parks", "Adult puzzle fans"],
    ["journal", "Daily gratitude journal", "Women"],
    ["planner", "Undated weekly planner", "Busy moms"],
    ["log-book", "Bird watching log", "Birders"],
    ["mystery", "Murder mystery puzzles", "Adults"],
    ["notebook", "Notebook", "Students"],
  ])("fills all seven boxes for a %s book about %s", (bookType, topic, audience) => {
    const { title, keywords } = phrases(bookType, topic, audience);
    expect(new Set(keywords).size).toBe(7);
    const v = validateListing({ title, subtitle: "", author: "A", description: "x".repeat(400), keywords, categories: ["a"], isbn: { kind: "kdp-free", value: "" } } as never, bookType as never);
    expect(v.errors.filter((e) => /keyword/i.test(e))).toEqual([]);
    expect(v.warnings.filter((e) => /keyword/i.test(e))).toEqual([]);
  });
  it("only names the school years the book's ages reach", () => {
    expect(phrases("activity", "Animal mazes", "Kids ages 8 to 12").keywords.join(" ")).not.toMatch(/preschool|kindergarten|first grade/);
    expect(phrases("activity", "Letter tracing", "Preschoolers ages 3 to 5").keywords.join(" ")).toMatch(/preschool/);
    expect(phrases("activity", "Letter tracing", "Preschoolers ages 3 to 5").keywords.join(" ")).not.toMatch(/grade/);
  });
});

describe("covers that suit the subject", () => {
  it("picks readable colors by what a children's book is about", () => {
    const first = (topic: string) => genreOf({ bookType: "coloring", topic, audience: "Kids ages 4 to 8" }).palettes[0];
    expect(first("Christmas coloring book")).toBe("holly");
    expect(first("Halloween coloring book")).toBe("spooky");
    expect(first("Dinosaur coloring book")).toBe("meadow");
    const topics = ["Ocean", "Dinosaur", "Outer space", "Unicorn", "Christmas", "Halloween", "Autumn", "Woodland animals", "Trucks"];
    expect(new Set(topics.map(first)).size).toBeGreaterThanOrEqual(8);
    // Books without drawings keep their genre's colors.
    expect(genreOf({ bookType: "puzzle", topic: "Christmas word search", audience: "Adults" }).palettes).not.toContain("holly");
    for (const p of PALETTES) expect(contrastRatio(p.fg, p.bg)!, p.id).toBeGreaterThanOrEqual(4.5);
  });

  it("shows three pages of a book that is one long section", () => {
    const p = createProject({ name: "Ocean", bookType: "coloring", trimId: "8.5x11", paper: "white", ink: "black", bleed: false, interior: [{ kind: "title-page", title: "Ocean", subtitle: "", author: "A" }, { kind: "coloring-pages", themes: ["ocean"], count: 30, style: "kids", blankBacks: true, seed: 3 }] });
    const shown = thumbnailPages(p);
    expect(new Set(shown).size).toBe(3);
    for (const i of shown) expect(p.interior.pages[i].generator?.kind).toBe("coloring-pages");
  });

  it("doesn't plan a Kindle eBook of a book made to be colored in", () => {
    const p = createProject({ name: "Ocean", bookType: "coloring", trimId: "8.5x11", paper: "white", ink: "black", bleed: false, interior: [{ kind: "coloring-pages", themes: ["ocean"], count: 30, style: "kids", blankBacks: true, seed: 3 }] });
    const r = planNewBook(p, [], DEFAULT_AUTOPLAN, "2026-11-04T12:00:00Z");
    expect(r.planned.map((x) => x.kind)).toEqual(["paperback"]);
    expect(r.skipped.find((s) => s.kind === "ebook")?.reason).toMatch(/can't color/);
  });
});

describe("finding lines and spaces", () => {
  it("keeps the part of a straight edge that shows when its corner is hidden", () => {
    const shapes = [area(box(10, 10, 100, 60)), area(box(90, 40, 60, 60))];
    const [back] = visible(shapes, rasterize(shapes, 200, 200, 2));
    const pts = back.flatMap((s) => flatten(s.g).flatMap((p) => p.points));
    const near = (x: number, y: number) => pts.some(([px, py]) => Math.hypot(px - x, py - y) < 3);
    // The bottom edge runs under the second box from x = 90; the right edge from y = 40.
    expect(near(88, 70)).toBe(true);
    expect(near(110, 38)).toBe(true);
    expect(near(110, 70)).toBe(false);
  });

  it("puts a number in the middle of its space, not on the line beside it", () => {
    const red = { ...area(box(0, 0, 200, 200)), color: "#e8605a" };
    const blue = { ...area(box(40, 40, 80, 60)), color: "#5a9bd8" };
    const green = { ...area(box(100, 80, 60, 60)), color: "#5fae6b" };
    const shapes = [red, blue, green];
    const found = regions(shapes, rasterize(shapes, 200, 200, 1), 1.8);
    const at = found.find((r) => r.crayon === "Blue")!;
    expect(at.x - at.r).toBeGreaterThanOrEqual(39);
    expect(at.y - at.r).toBeGreaterThanOrEqual(39);
    expect(at.x + at.r).toBeLessThanOrEqual(121);
    expect(at.y + at.r).toBeLessThanOrEqual(101);
  });
});
