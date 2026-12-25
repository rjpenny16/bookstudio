import type { Element, Project } from "@/lib/schema/project";
import { plural } from "@/lib/util/text";

export interface AiUsage {
  text: boolean;
  images: boolean;
  /** Pictures from the built-in drawing library, on the pages or the cover. */
  drawings: boolean;
  textSources: string[];
  imageSources: string[];
}

/**
 * KDP counts a picture as AI-generated when an AI-based tool created it, however
 * much it was edited afterwards. The shapes in the built-in drawing library were
 * written by an AI, so books that use them say so unless the publisher decides
 * otherwise. Source: https://kdp.amazon.com/en_US/help/topic/G200672390
 */
export const DRAWINGS_NOTE = "This book uses BookStudio's built-in drawings. An AI wrote their shapes, and KDP counts pictures made by an AI-based tool as AI-generated, so \"yes\" for images is the safe answer. The answer is for Amazon only; shoppers don't see it.";

const isDrawing = (el: Element) => el.type === "path" && !!el.layers?.length;

/** True when at least half of the book's filled pages hold a drawing: a coloring book, not a journal with a picture on it. */
export function mostlyPictures(project: Project): boolean {
  const filled = project.interior.pages.filter((p) => p.elements.length > 0);
  return filled.length > 0 && filled.filter((p) => p.elements.some(isDrawing)).length * 2 >= filled.length;
}

/** Derive what KDP's AI-disclosure questions should say from artifact provenance. */
export function aiUsage(project: Project): AiUsage {
  const textSources = new Set<string>();
  const imageSources = new Set<string>();
  const scan = (els: Element[], where: string) => {
    for (const el of els) {
      if (el.provenance?.origin !== "ai-generated") continue;
      if (el.type === "image") imageSources.add(where);
      else textSources.add(where);
    }
  };
  project.interior.pages.forEach((p, i) => scan(p.elements, `interior p.${i + 1}`));
  scan(project.cover.elements, "cover");
  for (const a of project.assets) if (a.origin === "ai-generated") imageSources.add(`asset ${a.name}`);
  for (const run of project.modelRuns) for (const o of run.outputs) if (o.startsWith("listing.")) textSources.add(o);
  // Collapse the per-page entries for readability.
  const pagesWithAi = [...textSources].filter((s) => s.startsWith("interior")).length;
  const text = [...textSources].filter((s) => !s.startsWith("interior"));
  if (pagesWithAi) text.unshift(plural(pagesWithAi, "interior page"));
  const drawings = project.cover.elements.some(isDrawing) || project.interior.pages.some((p) => p.elements.some(isDrawing));
  return { text: textSources.size > 0, images: imageSources.size > 0, drawings, textSources: text, imageSources: [...imageSources] };
}
