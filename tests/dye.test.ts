import { describe, expect, it } from "vitest";
import { CATALOG, kindNamed, subjectOf, topicFor } from "@/lib/agent/catalog";
import { SEASONS } from "@/lib/agent/seasons";
import { inferSetup } from "@/lib/agent/setup";
import { PALETTES } from "@/lib/cover/templates";
import { BRAND_DYE, coverDye, isDye, KIND_DYES } from "@/lib/ui/dye";
import { contrastRatio, fromOklch, toOklch } from "@/lib/util/color";
import { EXAMPLES } from "@/components/autopilot/SetupForm";

describe("oklch", () => {
  it("goes there and back", () => {
    for (const c of ["#ffd84a", "#0b4f6c", "#ffffff", "#000000", "#c9215f"]) expect(fromOklch(toOklch(c)!)).toBe(c);
  });
  it("keeps the hue of a color no screen can show", () => {
    const [, , h] = toOklch(fromOklch([0.84, 0.4, 250]))!;
    expect(Math.abs(h - 250)).toBeLessThan(4);
  });
});

describe("the color of a book", () => {
  it("every kind of book has its own pair, and text in one reads on the other", () => {
    for (const e of CATALOG) {
      const d = KIND_DYES[e.id];
      expect(d, e.id).toBeDefined();
      expect(contrastRatio(d.stage, d.ink), e.id).toBeGreaterThanOrEqual(6);
      // The ink is also the accent on white paper, and the stage is the accent in dark mode.
      expect(contrastRatio(d.ink, "#ffffff"), e.id).toBeGreaterThanOrEqual(7);
    }
    expect(new Set(CATALOG.map((e) => KIND_DYES[e.id].stage)).size).toBe(CATALOG.length);
  });

  it("a project takes the main color of its cover, in a pair that reads", () => {
    for (const p of PALETTES) {
      const d = coverDye({ background: p.bg, paletteId: p.id });
      expect(contrastRatio(d.stage, d.ink), p.id).toBeGreaterThanOrEqual(5.5);
      expect(contrastRatio(d.ink, "#ffffff"), p.id).toBeGreaterThanOrEqual(7);
    }
    const [, , hue] = toOklch(coverDye({ background: "#0b4f6c", paletteId: "ocean" }).stage)!;
    const [, , cover] = toOklch("#0b4f6c")!;
    expect(Math.abs(hue - cover)).toBeLessThan(6);
  });

  it("a pale cover gives its accent, and a white one the studio's own color", () => {
    const lavender = PALETTES.find((p) => p.id === "lavender")!;
    const [, , hue] = toOklch(coverDye({ background: lavender.bg, paletteId: "lavender" }).ink)!;
    const [, , accent] = toOklch(lavender.accent)!;
    expect(Math.abs(hue - accent)).toBeLessThan(6);
    expect(coverDye({ background: "#ffffff" })).toEqual(BRAND_DYE);
    expect(coverDye({ background: "" })).toEqual(BRAND_DYE);
  });

  it("only takes back a remembered pair that is one", () => {
    expect(isDye({ stage: "#ffd84a", ink: "#063f4b" })).toBe(true);
    for (const bad of [null, "x", {}, { stage: "red", ink: "url(x)" }, { stage: "#ffd84a" }]) expect(isDye(bad)).toBe(false);
  });
});

describe("the kind of book the words name", () => {
  const at = (id: string) => CATALOG.find((e) => e.id === id)!;

  it.each(CATALOG.map((e) => [e.id, e] as const))("%s: knows its own ideas", (id, e) => {
    for (const i of e.ideas) {
      // Two ideas really are another kind of book: mazes with word puzzles, and cryptograms on their own.
      if (id === "variety") expect(kindNamed(i.topic)?.group, i.topic).toMatch(/puzzles|kids/);
      else if (e.group === "coloring") expect(kindNamed(i.topic, e)?.id, i.topic).toBe(id);
      else expect(kindNamed(i.topic)?.id, i.topic).toBe(id);
    }
  });

  it("an idea reads as a subject in the sentence, and still builds the same book", () => {
    for (const e of CATALOG) for (const i of e.ideas) expect(topicFor(e, subjectOf(e, i.topic)), i.topic).toBe(i.topic);
    const reads = (id: string, n = 0) => `Make ${at(id).phrase} ${at(id).link} ${subjectOf(at(id), at(id).ideas[n].topic)}`;
    expect(reads("kids-coloring")).toBe("Make a kids' coloring book about dinosaurs");
    expect(reads("bold-easy")).toBe("Make a bold and easy coloring book about cozy moments");
    expect(reads("how-to-draw")).toBe("Make a how to draw book about animals");
    expect(reads("mystery")).toBe("Make a murder mystery set at a country manor");
    expect(reads("log-book")).toBe("Make a log book to log fishing");
  });

  it("agrees with the book that would be built", () => {
    const type: Record<string, string> = { coloring: "coloring", activity: "activity", puzzle: "puzzle" };
    for (const i of [...SEASONS.flatMap((s) => s.ideas), ...EXAMPLES]) {
      const kind = kindNamed(i.topic);
      expect(kind, i.topic).toBeDefined();
      const want = inferSetup(i.topic, i.audience).bookType;
      const got = inferSetup(kind!.ideas[0].topic, kind!.ideas[0].audience).bookType;
      expect(type[got] ?? got, i.topic).toBe(want);
    }
  });

  it("says nothing about a bare subject, or a word that only looks like a kind", () => {
    for (const t of ["", "  ", "sharks", "dinosaurs", "withdrawal", "logic", "recording studio", "mazda cars"]) expect(kindNamed(t), t).toBeUndefined();
  });

  it("stays with the kind already chosen when the words fit it too", () => {
    expect(kindNamed("cats coloring book", at("bold-easy"))?.id).toBe("bold-easy");
    expect(kindNamed("cats coloring book", at("sudoku"))?.id).toBe("kids-coloring");
    expect(kindNamed("mandala coloring book", at("kids-coloring"))?.id).toBe("detailed-coloring");
    expect(kindNamed("sudoku puzzles", at("variety"))?.id).toBe("sudoku");
  });
});
