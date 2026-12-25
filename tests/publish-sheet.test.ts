import { describe, expect, it } from "vitest";
import { readingAgeFor, readingAgeOf } from "@/lib/kdp/readingAge";
import { runPreflight } from "@/lib/preflight";
import { aiUsage } from "@/lib/preflight/aiUsage";
import { applyFix } from "@/lib/preflight/fixes";
import { authorName, inkAndPaper, openFields, publishSheet, reviewTime, sheetText } from "@/lib/publish/sheet";
import { createProject, type NewProjectInput } from "@/lib/schema/factory";
import { editionDraft } from "@/lib/schema/formats";
import type { FormatKind, Project } from "@/lib/schema/project";

function book(over: Partial<NewProjectInput> = {}): Project {
  const p = createProject({ name: "Ocean Animals", bookType: "coloring", trimId: "8.5x11", paper: "white", ink: "black", bleed: false, author: "Ada Lovelace Writer", interior: [{ kind: "coloring-pages", themes: ["ocean"], count: 30, style: "kids", blankBacks: true, seed: 1 }], ...over });
  p.brief.audience = "Kids ages 4 to 8";
  Object.assign(p.metadata, { title: "Ocean Animals Coloring Book", subtitle: "30 drawings", description: "Color the sea.", keywords: ["sea life", "", "gifts for kids"], categories: ["A > B", "C > D"], listPriceUsd: 7.99 });
  p.metadata.aiDisclosure = { text: "none", images: "most", translation: "none", confirmed: true };
  return p;
}
const field = (p: Project, id: string, format: FormatKind = "paperback") => publishSheet(p, format).flatMap((s) => s.fields).find((f) => f.id === id);

describe("reading age", () => {
  it("reads the age a book is for", () => {
    expect(readingAgeFor("Kids ages 4 to 8")).toEqual({ min: 4, max: 8 });
    expect(readingAgeFor("kids ages 6-9")).toEqual({ min: 6, max: 9 });
    expect(readingAgeFor("3-5 year olds")).toEqual({ min: 3, max: 5 });
    expect(readingAgeFor("Boys age 8 and up")).toEqual({ min: 8, max: 12 });
    expect(readingAgeFor("Preschoolers")).toEqual({ min: 3, max: 5 });
    expect(readingAgeFor("Toddlers")).toEqual({ min: 1, max: 3 });
    expect(readingAgeFor("Kids")).toEqual({ min: 4, max: 8 });
    expect(readingAgeFor("Seniors ages 65 and up")).toBeNull();
    expect(readingAgeFor("Adults who like to relax")).toBeNull();
  });

  it("is the publisher's to change, or to turn off", () => {
    const p = book();
    expect(readingAgeOf(p)).toEqual({ min: 4, max: 8 });
    p.metadata.readingAge = { min: 5, max: 7 };
    expect(readingAgeOf(p)).toEqual({ min: 5, max: 7 });
    p.metadata.readingAge = null;
    expect(readingAgeOf(p)).toBeNull();
  });
});

describe("KDP field sheet", () => {
  it("asks in KDP's order", () => {
    const ids = (page: number) => publishSheet(book(), "paperback")[page].fields.map((f) => f.id);
    expect(ids(0)).toEqual(["language", "title", "subtitle", "author-first", "author-last", "description", "rights", "explicit", "reading-age", "marketplace", "category-1", "category-2", "low-content", "keyword-1", "keyword-2", "published", "release"]);
    expect(ids(1)).toEqual(["isbn", "ink", "trim", "bleed", "finish", "manuscript", "cover", "barcode", "ai", "ai-text", "ai-images", "ai-translation", "preview"]);
    expect(ids(2)).toEqual(["territories", "price-market", "price", "expanded", "proof"]);
  });

  it("answers for this book", () => {
    const p = book();
    expect(openFields(publishSheet(p, "paperback"))).toEqual([]);
    expect(field(p, "reading-age")?.value).toBe("Minimum 4, maximum 8");
    expect(field(p, "keyword-2")?.value).toBe("gifts for kids");
    expect(field(p, "isbn")?.value).toBe("Get a free KDP ISBN");
    expect(field(p, "low-content")?.value).toBe("Leave it unticked");
    expect(field(p, "trim")?.value).toBe("8.5 x 11 in");
    expect(field(p, "price")?.value).toBe("7.99");
    expect(field(p, "price")?.hint).toMatch(/to print and about \$\d/);
    // Just under KDP's royalty threshold, it says what the higher rate would pay.
    expect(field(p, "price")?.hint).toMatch(/At \$9\.99 KDP pays 60% instead of 50%, about \$\d\.\d\d a copy/);
    p.metadata.listPriceUsd = 9.99;
    expect(field(p, "price")?.hint).not.toContain("instead of");
    expect(inkAndPaper("black", "cream")).toBe("Black & white interior with cream paper");
    expect(inkAndPaper("premium-color", "white")).toBe("Premium color interior with white paper");
    expect(reviewTime(p)).toContain("3 to 4 weeks");
  });

  it("follows KDP's rules for low-content books", () => {
    const p = book({ bookType: "notebook", interior: [{ kind: "lined", count: 120, spacingIn: 0.3, header: false }] });
    expect(field(p, "low-content")?.value).toBe("Tick it");
    expect(field(p, "isbn")?.value).toBe("Publish without an ISBN");
    expect(field(p, "release")).toBeUndefined();
    expect(field(p, "expanded")?.hint).toContain("can't use it");
  });

  it("says what is missing instead of leaving a blank", () => {
    const p = book();
    Object.assign(p.metadata, { title: "", description: "", keywords: [], categories: [], listPriceUsd: 1 });
    p.metadata.aiDisclosure.confirmed = false;
    const open = openFields(publishSheet(p, "paperback")).map((f) => f.id);
    expect(open).toEqual(["title", "description", "category-1", "keyword-1", "ai", "price"]);
    expect(field(p, "price")?.missing).toMatch(/minimum for this book is \$/);
    expect(field(p, "ai")?.source).toBe("review");
  });

  it("puts a brand in the last-name box and splits a person's name", () => {
    expect(authorName("R.P. Paper Co.")).toEqual({ first: "", last: "R.P. Paper Co.", brand: true });
    expect(authorName("Ada Lovelace Writer")).toEqual({ first: "Ada Lovelace", last: "Writer", brand: false });
    expect(authorName("Bramble")).toMatchObject({ first: "", last: "Bramble" });
  });

  it("covers the other formats, each with its own price and ISBN", () => {
    const p = book({ trimId: "8.25x11", interior: [{ kind: "coloring-pages", themes: ["ocean"], count: 45, style: "kids", blankBacks: true, seed: 1 }] });
    Object.assign(editionDraft(p, "hardcover"), { enabled: true, listPriceUsd: 19.99 });
    Object.assign(editionDraft(p, "ebook"), { enabled: true, listPriceUsd: 2.99 });
    expect(field(p, "price", "hardcover")?.value).toBe("19.99");
    expect(field(p, "expanded", "hardcover")).toBeUndefined();
    expect(field(p, "price", "ebook")?.value).toBe("2.99");
    expect(field(p, "manuscript", "ebook")?.file).toBe("epub");
    expect(field(p, "low-content", "ebook")).toBeUndefined();
    const text = sheetText(p, ["paperback", "ebook"]);
    expect(text).toContain("PAPERBACK DETAILS");
    expect(text).toContain("KINDLE EBOOK PRICING");
    expect(text).toContain("Book title: Ocean Animals Coloring Book");
    expect(text).toContain("can't write in a Kindle eBook");
  });
});

describe("telling KDP about the built-in drawings", () => {
  const disclosure = (p: Project) => runPreflight(p).checks.find((c) => c.id === "ai-disclosure")!;

  it("suggests yes for a picture book, and warns without blocking when the publisher says no", () => {
    const p = book();
    p.metadata.aiDisclosure = { text: "none", images: "none", translation: "none", confirmed: true };
    expect(aiUsage(p)).toMatchObject({ drawings: true, images: false, text: false });
    expect(disclosure(p)).toMatchObject({ status: "warn", fix: { id: "suggest-ai-disclosure" } });
    const fixed = applyFix(p, "suggest-ai-disclosure");
    expect(fixed.metadata.aiDisclosure.images).toBe("most");
    expect(disclosure(fixed).status).toBe("pass");
  });

  it("doesn't concern books without drawings", () => {
    const p = book({ bookType: "puzzle", name: "Sudoku", interior: [{ kind: "sudoku", count: 24, difficulty: "easy", perPage: 1, solutions: true, seed: 1 }] });
    p.metadata.aiDisclosure = { text: "none", images: "none", translation: "none", confirmed: true };
    expect(aiUsage(p).drawings).toBe(false);
    expect(disclosure(p).status).toBe("pass");
  });
});
