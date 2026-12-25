import { describe, expect, it } from "vitest";
import { assembleBook, describeBook, planSections, validateBlueprint } from "@/lib/agent/blueprint";
import { isForKids, isForLittleOnes, traceSetFor } from "@/lib/agent/pictures";
import { recipeBlueprint } from "@/lib/agent/recipes";
import { inferSetup } from "@/lib/agent/setup";
import { offlineTask } from "@/lib/ai/offline";
import { capacity, cast, planDrawings, THEMES, themesFor, themesOf } from "@/lib/art/themes";
import { coverBadge, whatsInside } from "@/lib/cover/inside";
import { coverPicture, stars } from "@/lib/cover/picture";
import { ACTIVITY_KINDS, activityCount, isActivity, isKeyed } from "@/lib/generators/activities";
import { estimatePageCount, generatePages, GENERATORS, type GeneratorConfig } from "@/lib/generators/pages";
import { interiorStyle } from "@/lib/generators/style";
import { interiorGeometry, isRecto, safeArea } from "@/lib/kdp/geometry";
import { runPreflight } from "@/lib/preflight";
import { elementBounds } from "@/lib/schema/elements";
import { createProject, type SectionInput } from "@/lib/schema/factory";
import type { PathElement } from "@/lib/schema/project";

const style = interiorStyle({ genre: "kids-coloring", largePrint: false });
const specFor = (trimId: string) => createProject({ name: "T", bookType: "activity", trimId, paper: "white", ink: "black", bleed: false, author: "A", interior: [] }).spec;
const spec = specFor("8.5x11");
const configOf = (s: SectionInput): GeneratorConfig => ("config" in s ? (s.config as GeneratorConfig) : (s as GeneratorConfig));

/** The whole offline plan of a book, as autopilot builds it. */
function book(topic: string, audience: string, pageTarget: number) {
  const setup = inferSetup(topic, audience);
  const ctx = { bookType: setup.bookType, topic, audience, notes: "" };
  const { blueprint } = validateBlueprint(recipeBlueprint(ctx), ctx);
  const input = { ...ctx, trimId: setup.trimId, pageTarget };
  const planned = planSections(blueprint, input);
  const sections = assembleBook(blueprint, planned, { ...input, title: topic, subtitle: "", author: "A" });
  return { setup, planned, sections, configs: sections.map(configOf) };
}

/** Sections with the 0-based page they open on. */
function opening(configs: GeneratorConfig[]) {
  let at = 0;
  return configs.map((config) => {
    const start = at;
    at += estimatePageCount(config);
    return { config, start };
  });
}

const BOOKS: Array<[topic: string, audience: string, pages: number, type: string, kinds: string[]]> = [
  ["Ocean animals coloring book", "Kids ages 4 to 8", 90, "coloring", ["coloring-pages"]],
  ["Dinosaur coloring book", "Toddlers ages 2 to 4", 80, "coloring", ["coloring-pages"]],
  ["Mandala coloring book", "Adults", 110, "coloring", ["coloring-pages"]],
  ["Farm color by number", "Kids ages 5 to 8", 80, "coloring", ["color-by-number"]],
  ["Dinosaur activity book", "Kids ages 4 to 8", 100, "activity", ["maze", "dot-to-dot", "word-search", "spot-difference", "i-spy", "coloring-pages"]],
  ["Preschool activity book", "Ages 3 to 5", 80, "activity", ["tracing", "coloring-pages", "shadow-match", "i-spy", "dot-to-dot"]],
  ["Letter tracing workbook", "Preschoolers", 100, "activity", ["tracing"]],
  ["Dot to dot animals", "Kids ages 5 to 8", 80, "activity", ["dot-to-dot"]],
  ["I spy Christmas", "Kids ages 2 to 5", 60, "activity", ["i-spy"]],
  ["Spot the difference", "Adults", 60, "activity", ["spot-difference"]],
  ["Scissor skills", "Preschoolers", 60, "activity", ["scissors"]],
  ["How to draw animals", "Kids ages 6 to 10", 70, "activity", ["how-to-draw"]],
  ["Mazes and word puzzles", "Kids ages 6 to 9", 80, "puzzle", ["maze", "word-search", "word-scramble"]],
];

describe("drawings and activities", () => {
  it.each(ACTIVITY_KINDS.map((k) => k))("%s makes the pages it says, inside the margins", (kind) => {
    const def = GENERATORS.find((g) => g.kind === kind)!;
    for (const trimId of ["8.5x11", "6x9"]) {
      const s = specFor(trimId);
      const cfg = def.defaults() as GeneratorConfig;
      const small = ("count" in cfg ? { ...cfg, count: kind === "tracing" ? 6 : 4 } : cfg) as GeneratorConfig;
      const pages = generatePages(small, { spec: s, style, pageCountHint: 80 });
      expect(pages.length, trimId).toBe(estimatePageCount(small));
      const g = interiorGeometry(s, 80);
      pages.forEach((p, i) => {
        // Pages can land on either side, so they must clear both.
        for (const side of [0, 1]) {
          const safe = safeArea(g, side);
          for (const el of p.elements) {
            const b = elementBounds(el);
            expect(b.x, `${trimId} p${i} ${el.name}`).toBeGreaterThanOrEqual(safe.x - 0.6);
            expect(b.y, `${trimId} p${i} ${el.name}`).toBeGreaterThanOrEqual(safe.y - 0.6);
            expect(b.x + b.width, `${trimId} p${i} ${el.name}`).toBeLessThanOrEqual(safe.x + safe.width + 0.6);
            expect(b.y + b.height, `${trimId} p${i} ${el.name}`).toBeLessThanOrEqual(safe.y + safe.height + 0.6);
          }
        }
      });
    }
  });

  it("makes the same pages from the same seed", () => {
    const cfg: GeneratorConfig = { kind: "coloring-pages", themes: ["farm"], count: 3, style: "kids", blankBacks: false, seed: 9 };
    const shape = () => generatePages(cfg, { spec, style, pageCountHint: 80 }).map((p) => p.elements.map((e) => (e as PathElement).layers));
    expect(shape()).toEqual(shape());
  });

  it("never prints the same drawing twice in a book, in any theme or style", () => {
    for (const t of THEMES)
      for (const s of ["simple", "kids", "bold", "detailed"] as const) {
        const cap = capacity([t], s);
        expect(cap, `${t.id}/${s}`).toBeGreaterThanOrEqual(12);
        const keys = planDrawings([t], s, 200, 3).map((p) => p.key);
        expect(new Set(keys).size, `${t.id}/${s}`).toBe(keys.length);
      }
    expect(new Set(cast(themesOf(["cats"]), 100, 4).map((s) => s.key)).size).toBe(100);
  });

  it("finds themes from the way people name them", () => {
    const first = (topic: string) => themesFor(topic.toLowerCase(), false)[0].id;
    expect(first("Cute kittens")).toBe("cats");
    expect(first("Trucks and diggers")).toBe("vehicles");
    expect(first("T-Rex world")).toBe("dinosaurs");
    expect(first("Santa and friends")).toBe("christmas");
    expect(first("Something with no theme at all")).toBe("animals");
  });
});

describe("reading the audience", () => {
  it("tells toddlers from schoolchildren from grown-ups", () => {
    expect(isForLittleOnes("Kids ages 2 to 4")).toBe(true);
    expect(isForLittleOnes("Kids ages 4 to 8")).toBe(false);
    expect(isForLittleOnes("Preschoolers")).toBe(true);
    expect(isForKids("Kids ages 4 to 8")).toBe(true);
    expect(isForKids("Adults who like to relax")).toBe(false);
  });

  it("reads what a tracing section traces from its title", () => {
    expect(traceSetFor("Trace the Letters")).toBe("letters");
    expect(traceSetFor("Trace the Numbers")).toBe("numbers");
    expect(traceSetFor("Trace the Shapes")).toBe("shapes");
    expect(traceSetFor("Trace the Lines")).toBe("lines");
  });
});

describe("planning picture books offline", () => {
  it.each(BOOKS)("%s for %s", (topic, audience, target, type, kinds) => {
    const { setup, planned, configs } = book(topic, audience, target);
    expect(setup.bookType).toBe(type);
    expect([...new Set(planned.map((p) => p.kind))].sort()).toEqual([...kinds].sort());
    const total = configs.reduce((n, c) => n + estimatePageCount(c), 0);
    expect(total % 2).toBe(0);
    expect(total).toBeGreaterThanOrEqual(24);
    expect(total).toBeLessThanOrEqual(target + 4);
    // Pages the app can draw itself are really there, not only estimated.
    for (const c of configs) if (isActivity(c)) expect(generatePages(c, { spec, style, pageCountHint: total }).length).toBe(estimatePageCount(c));
    for (const { config, start } of opening(configs)) {
      // A drawing with a blank back has its own sheet; steps to draw face the page they are copied on.
      if ("blankBacks" in config && config.blankBacks) expect(isRecto(start), `${config.kind} at ${start}`).toBe(true);
      if (config.kind === "how-to-draw") expect(isRecto(start)).toBe(false);
      if (config.kind === "section-divider") expect(isRecto(start + (config.blankBefore ? 1 : 0))).toBe(true);
    }
    // Every activity with answers has its key at the back.
    for (const c of configs) if (isActivity(c) && isKeyed(c.kind) && "part" in c && c.part === "puzzles") expect(configs.some((k) => k.kind === c.kind && "part" in k && k.part === "solutions" && "seed" in k && k.seed === c.seed)).toBe(true);
  });

  it("teaches the whole alphabet and every number, however short the book", () => {
    for (const pages of [60, 80, 120]) {
      const { planned } = book("Alphabet and number tracing workbook", "Preschoolers", pages);
      const count = (label: string) => activityCount(planned.find((p) => p.label === label)!.config as never);
      expect([26, 52]).toContain(count("Trace the Letters"));
      expect([10, 20]).toContain(count("Trace the Numbers"));
    }
  });

  it("numbers on from one section to the next without repeating a picture", () => {
    const { configs } = book("Dot to dot animals", "Kids ages 5 to 8", 80);
    const pictures = configs
      .filter((c) => c.kind === "dot-to-dot" && c.part === "puzzles")
      .flatMap((c) => generatePages(c, { spec, style, pageCountHint: 80 }))
      .map((p) => p.generator?.params?.picture);
    expect(pictures.length).toBeGreaterThan(50);
    expect(new Set(pictures).size).toBe(pictures.length);
    const starts = configs.flatMap((c) => (c.kind === "dot-to-dot" && c.part === "puzzles" ? [[c.startNumber, c.count]] : []));
    expect(starts[1][0]).toBe(starts[0][0]! + starts[0][1]!);
  });

  it("merges two coloring sections on one subject, which would draw the same pages", () => {
    const section = { subtitle: "", kind: "coloring-pages" as const, theme: "farm animals", sharePercent: 50, difficulty: "easy" as const };
    const ctx = { bookType: "coloring" as const, topic: "Farm coloring book", audience: "Kids ages 4 to 8", notes: "" };
    const { blueprint } = validateBlueprint({ ...recipeBlueprint(ctx), sections: [{ ...section, title: "On the Farm" }, { ...section, title: "More Farm Friends" }] }, ctx);
    expect(blueprint.sections).toHaveLength(1);
    expect(blueprint.sections[0].sharePercent).toBe(100);
  });

  it("says what the drawings show, so the listing can", () => {
    const { planned } = book("Ocean animals coloring book", "Kids ages 4 to 8", 90);
    expect(describeBook(planned)).toMatch(/\d+ coloring pages \(whales, dolphins/);
    const listing = offlineTask("listing", { workingTitle: "Ocean Animals Coloring Book", topic: "Ocean animals coloring book", audience: "Kids ages 4 to 8", bookType: "coloring", angle: "", interiorSummary: describeBook(planned), keywordIdeas: [], pageCount: 90, trim: '8.5" x 11"' } as never);
    expect(listing.description).toContain("whales");
    expect(listing.keywords).toHaveLength(7);
    for (const k of listing.keywords) expect(k.length).toBeLessThanOrEqual(50);
  });

  it("counts drawings, not blank backs, on the cover and passes the KDP checks", () => {
    const { setup, sections, planned } = book("Ocean animals coloring book", "Kids ages 4 to 8", 60);
    const p = createProject({ name: "Ocean", bookType: "coloring", trimId: setup.trimId, paper: "white", ink: "black", bleed: false, author: "A", interior: sections });
    p.metadata.title = "Ocean Animals Coloring Book";
    const drawings = activityCount(planned[0].config as never);
    expect(coverBadge(p)).toBe(`${drawings} drawings`);
    expect(whatsInside(p)[0]).toContain(`${drawings} coloring pages`);
    expect(whatsInside(p).at(-1)).toMatch(/Single-sided/);
    const bad = runPreflight(p).checks.filter((c) => c.status === "fail" && ["trim", "page-count", "interior-margins", "fonts", "blank-pages"].includes(c.id));
    expect(bad.map((c) => c.summary)).toEqual([]);
  });
});

describe("cover pictures", () => {
  it("stars the subject the book is named for", () => {
    const p = createProject({ name: "Fox", bookType: "coloring", trimId: "8.5x11", paper: "white", ink: "black", bleed: false, author: "A", interior: [{ kind: "coloring-pages", themes: ["woodland"], count: 12, style: "kids", blankBacks: true, seed: 2 }] });
    p.metadata.title = "Hedgehog Coloring Book";
    const pic = coverPicture(p);
    expect(pic.themes).toEqual(["woodland"]);
    expect(stars(themesOf(pic.themes), pic.topic)[0].name).toBe("Hedgehog");
    // Without a name to go on, the theme's best-known animal leads.
    expect(stars(themesOf(["ocean"]), "sea life")[0].name).toBe("Whale");
  });
});
