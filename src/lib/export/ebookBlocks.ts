import { generatePages, type GeneratorConfig } from "@/lib/generators/pages";
import { styleOf } from "@/lib/generators/style";
import type { Element, InteriorSection, Project } from "@/lib/schema/project";

/**
 * A text (reflowable) eBook as a list of blocks, from the book's interior sections in
 * page order. Prose becomes real text; puzzles and other pages that can't reflow become
 * pictures of their pages; writing space is left out, since nobody can write on a Kindle.
 * Pure (no browser APIs): image blocks name page indices that the caller renders.
 */
export type EbookBlock =
  | { type: "title"; title: string; subtitle: string; author: string }
  | { type: "chapter"; kicker: string; title: string; paragraphs: string[] }
  | { type: "text"; title: string; paragraphs: string[] }
  | { type: "heading"; kicker: string; title: string; subtitle: string }
  | { type: "images"; label: string; pageIndices: number[] };

export interface EbookPlan {
  blocks: EbookBlock[];
  /** Labels of sections left out (writing space, the printed contents). */
  omitted: string[];
  /** Labels of prose sections shown as pictures of their pages, because their pages no longer match their text. */
  asPictures: string[];
}

type Kind = GeneratorConfig["kind"];

/** Pages for writing or filling in, which a Kindle can't offer. The printed contents is replaced by the Kindle's own. */
const LEFT_OUT = new Set<Kind>(["lined", "dot-grid", "graph", "handwriting", "music", "gratitude", "daily-planner", "habit-tracker", "log", "monthly-calendar", "weekly-spread", "belongs-to", "blank", "color-test", "sketch-page", "table-of-contents"]);

/** Sections that are prose. */
const TEXT_KINDS = new Set<Kind>(["story", "text-page", "title-page", "section-divider", "journal-prompts"]);

/** Paragraphs as the print layout sets them: every line break starts a new paragraph. */
export const paragraphs = (body: string) =>
  body
    .replace(/\r\n?/g, "\n")
    .split(/\n/)
    .map((p) => p.trim())
    .filter(Boolean);

/** The words a set of elements shows, lower case, without punctuation: line wrapping and layout don't change them. */
const shownWords = (els: Element[]) =>
  els
    .flatMap((e) => (e.type === "text" ? e.text.split(/\s+/) : []))
    .map((w) => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ""))
    .filter(Boolean);

/**
 * Whether a prose section's pages still show what its source text prints. The eBook takes
 * prose from the source, so pages edited on the Interior tab (text changed, elements added,
 * pages split, moved, duplicated or deleted) must not be replaced by it. The section is
 * generated again and its words compared with the words on the pages now; anything added by
 * hand or marked as edited counts as a change.
 */
function matchesSource(project: Pick<Project, "interior" | "spec" | "assets">, section: InteriorSection, run: number[], sectionPages: number): boolean {
  if (run.length !== sectionPages) return false;
  const els = run.flatMap((i) => project.interior.pages[i].elements);
  if (els.some((e) => e.provenance?.origin === "human" || e.provenance?.origin === "user-upload" || e.provenance?.humanEdited)) return false;
  if (section.config.kind === "text-page" && section.config.picture) return false;
  let fresh: Element[];
  try {
    fresh = generatePages(section.config, { spec: project.spec, pageCountHint: project.interior.pages.length, style: styleOf(project), assets: project.assets }).flatMap((pg) => pg.elements);
  } catch {
    return false;
  }
  const a = shownWords(fresh);
  const b = shownWords(els);
  return a.length === b.length && a.every((w, k) => w === b[k]);
}

function textBlock(cfg: GeneratorConfig): EbookBlock | null {
  switch (cfg.kind) {
    case "story":
      return { type: "chapter", kicker: cfg.kicker ?? "", title: cfg.title, paragraphs: paragraphs(cfg.body) };
    case "text-page":
      return { type: "text", title: cfg.title, paragraphs: paragraphs(cfg.body) };
    case "title-page":
      return { type: "title", title: cfg.title, subtitle: cfg.subtitle, author: cfg.author };
    case "section-divider":
      return { type: "heading", kicker: cfg.kicker ?? "", title: cfg.title, subtitle: cfg.subtitle };
    case "journal-prompts":
      return { type: "text", title: "", paragraphs: cfg.prompts.map((p) => p.trim()).filter(Boolean) };
    default:
      return null;
  }
}

/**
 * Walk the pages in order, one block per run of pages from the same section. Prose whose
 * pages still match its source becomes text; prose that was edited, or whose pages were
 * split up, becomes pictures of the pages in their place, so the eBook says what the print
 * book says and nothing is repeated.
 */
export function sectionsToBlocks(project: Pick<Project, "interior" | "spec" | "assets">): EbookPlan {
  const sections = new Map(project.interior.sections.map((s) => [s.id, s]));
  const blocks: EbookBlock[] = [];
  const omitted: string[] = [];
  const asPictures: string[] = [];
  const pages = project.interior.pages;
  const pageCount = new Map<string, number>();
  for (const pg of pages) if (pg.sectionId) pageCount.set(pg.sectionId, (pageCount.get(pg.sectionId) ?? 0) + 1);
  const once = (list: string[], label: string) => void (list.includes(label) || list.push(label));
  for (let i = 0; i < pages.length; ) {
    const sid = pages[i].sectionId;
    let j = i + 1;
    while (j < pages.length && pages[j].sectionId === sid) j++;
    const section = sid ? sections.get(sid) : undefined;
    const kind = section?.config.kind;
    const indices = Array.from({ length: j - i }, (_, k) => i + k);
    const pictures = () => blocks.push({ type: "images", label: section?.label ?? "Pages", pageIndices: indices });
    if (section && kind && LEFT_OUT.has(kind)) once(omitted, section.label);
    else if (section && kind && TEXT_KINDS.has(kind)) {
      const b = matchesSource(project, section, indices, pageCount.get(section.id) ?? 0) ? textBlock(section.config) : null;
      if (b) blocks.push(b);
      else {
        once(asPictures, section.label);
        pictures();
      }
    } else pictures();
    i = j;
  }
  return { blocks, omitted, asPictures };
}

/** Words of prose in the book (story chapters and text pages), to choose a text eBook by default. */
export function storyWords(project: Pick<Project, "interior">): number {
  let n = 0;
  for (const s of project.interior.sections) {
    if (s.config.kind === "story" || s.config.kind === "text-page") n += s.config.body.split(/\s+/).filter(Boolean).length;
  }
  return n;
}

/** Books with a story read better as a text eBook; everything else keeps its print layout. */
export function ebookLayoutDefault(project: Pick<Project, "interior">): "fixed" | "text" {
  return project.interior.sections.some((s) => s.config.kind === "story") || storyWords(project) > 1500 ? "text" : "fixed";
}

/** The layout the eBook is built in: the author's choice, else the default for the book. */
export function ebookLayoutOf(project: Pick<Project, "interior" | "formats">): "fixed" | "text" {
  return project.formats?.find((f) => f.kind === "ebook")?.ebookLayout ?? ebookLayoutDefault(project);
}
