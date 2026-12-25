import { describe, expect, it } from "vitest";
import { validateBlueprint } from "@/lib/agent/blueprint";
import { CATALOG, CATALOG_GROUPS, topicFor } from "@/lib/agent/catalog";
import { catalogArt } from "@/lib/agent/catalogArt";
import { undrawnSubject } from "@/lib/agent/pictures";
import { recipeBlueprint } from "@/lib/agent/recipes";
import { easter, SEASONS, upcomingSeasons } from "@/lib/agent/seasons";
import { AUTOPILOT_BOOK_TYPES, inferSetup } from "@/lib/agent/setup";
import { COVER_TEMPLATES, PALETTES } from "@/lib/cover/templates";
import { themesIn } from "@/lib/art/themes";

/** What each kind of book must come out as: its book type and the pages it is mostly made of. */
const MADE: Record<string, { type: string; kinds: string[] }> = {
  "kids-coloring": { type: "coloring", kinds: ["coloring-pages"] },
  "bold-easy": { type: "coloring", kinds: ["coloring-pages"] },
  "detailed-coloring": { type: "coloring", kinds: ["coloring-pages"] },
  "color-by-number": { type: "coloring", kinds: ["color-by-number"] },
  activity: { type: "activity", kinds: ["i-spy", "dot-to-dot", "coloring-pages"] },
  tracing: { type: "activity", kinds: ["tracing"] },
  "dot-to-dot": { type: "activity", kinds: ["dot-to-dot"] },
  "kids-mazes": { type: "puzzle", kinds: ["maze"] },
  "i-spy": { type: "activity", kinds: ["i-spy"] },
  "how-to-draw": { type: "activity", kinds: ["how-to-draw"] },
  scissors: { type: "activity", kinds: ["scissors"] },
  "word-search": { type: "puzzle", kinds: ["word-search"] },
  sudoku: { type: "puzzle", kinds: ["sudoku"] },
  crossword: { type: "puzzle", kinds: ["crossword"] },
  variety: { type: "puzzle", kinds: [] },
  mystery: { type: "mystery", kinds: [] },
  journal: { type: "journal", kinds: [] },
  planner: { type: "planner", kinds: ["weekly-spread", "daily-planner"] },
  "log-book": { type: "log-book", kinds: ["log"] },
  notebook: { type: "notebook", kinds: [] },
};

function built(topic: string, audience: string) {
  const { bookType } = inferSetup(topic, audience);
  const ctx = { bookType, topic, audience, notes: "" };
  return { bookType, kinds: validateBlueprint(recipeBlueprint(ctx), ctx).blueprint.sections.map((s) => s.kind as string) };
}

describe("book catalog", () => {
  it.each(CATALOG.map((e) => [e.id, e] as const))("%s: every idea, and a bare subject, builds that kind of book", (id, e) => {
    const want = MADE[id];
    expect(want, id).toBeDefined();
    expect(CATALOG_GROUPS.some((g) => g.id === e.group)).toBe(true);
    for (const i of [...e.ideas, { topic: topicFor(e, "sharks"), audience: e.audience }]) {
      const got = built(i.topic, i.audience);
      expect(got.bookType, i.topic).toBe(want.type);
      for (const k of want.kinds) expect(got.kinds, i.topic).toContain(k);
      if (want.kinds.length === 1) expect(new Set(got.kinds), i.topic).toEqual(new Set(want.kinds));
    }
  });

  it("draws a sample cover and page for each", () => {
    for (const e of CATALOG) {
      expect(COVER_TEMPLATES.some((t) => t.id === e.sample.template), e.id).toBe(true);
      expect(PALETTES.some((p) => p.id === e.sample.palette), e.id).toBe(true);
      const a = catalogArt(e);
      expect(a.cover.elements.length, e.id).toBeGreaterThan(3);
      expect(a.page.elements.length, e.id).toBeGreaterThan(0);
    }
  });

  it("only offers picture ideas the drawing library can draw", () => {
    for (const e of CATALOG) for (const i of e.ideas) if (["coloring", "activity"].includes(inferSetup(i.topic, i.audience).bookType)) expect(undrawnSubject(i.topic), i.topic).toBeNull();
    expect(undrawnSubject("lighthouse coloring book")).toBe("lighthouse");
    expect(undrawnSubject("Fun Coloring Book for kids")).toBeNull();
    expect(undrawnSubject("shark coloring book")).toBeNull();
  });

  it("adds the kind of book to a subject only when the topic doesn't say", () => {
    const mazes = CATALOG.find((e) => e.id === "kids-mazes");
    expect(topicFor(mazes, " dinosaur ")).toBe("dinosaur mazes");
    expect(topicFor(mazes, "Dinosaur Mazes")).toBe("Dinosaur Mazes");
    expect(topicFor(mazes, " ")).toBe("");
    expect(topicFor(undefined, "sharks")).toBe("sharks");
  });
});

describe("seasons", () => {
  const day = (d: Date) => d.toISOString().slice(0, 10);

  it("knows the days", () => {
    expect([2025, 2026, 2027, 2028].map((y) => day(easter(y)))).toEqual(["2025-04-20", "2026-04-05", "2027-03-28", "2028-04-16"]);
    const on = (id: string, y: number) => day(SEASONS.find((s) => s.id === id)!.day(y));
    expect(on("mothers-day", 2026)).toBe("2026-05-10");
    expect(on("fathers-day", 2026)).toBe("2026-06-21");
    expect(on("thanksgiving", 2026)).toBe("2026-11-26");
  });

  it("offers the next three there is still time for, across the new year", () => {
    const got = upcomingSeasons(new Date(2026, 11, 25));
    expect(got.map((s) => s.id)).toEqual(["easter", "mothers-day", "fathers-day"]);
    expect(day(got[0].uploadBy)).toBe("2027-01-17");
    expect(upcomingSeasons(new Date(2027, 9, 15))[0]).toMatchObject({ id: "christmas" });
  });

  it("has ideas autopilot can build, with drawings for each picture book", () => {
    for (const s of SEASONS)
      for (const i of s.ideas) {
        const { bookType } = built(i.topic, i.audience);
        expect(AUTOPILOT_BOOK_TYPES, i.topic).toContain(bookType);
        if (bookType === "coloring" && !/letter/.test(i.topic)) expect(themesIn(i.topic).length, i.topic).toBeGreaterThan(0);
      }
  });
});
