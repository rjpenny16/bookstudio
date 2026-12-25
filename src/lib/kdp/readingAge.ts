import { isForKids, isForLittleOnes } from "@/lib/agent/pictures";
import type { Project, ReadingAge } from "@/lib/schema/project";

/**
 * The reading age KDP asks for under "Primary audience". It is optional on the
 * form, but a children's book without one may be left out of children's
 * categories and of searches by age.
 * Source: https://kdp.amazon.com/en_US/help/topic/G201506310
 */
export const READING_AGE = { min: 0, max: 18 } as const;

const clamp = (n: number) => Math.max(READING_AGE.min, Math.min(READING_AGE.max, Math.round(n)));

/** The reading age a topic and audience describe, or null for a book for adults. */
export function readingAgeFor(text: string): ReadingAge | null {
  const t = text.toLowerCase();
  const range = /\b(\d{1,2})\s*(?:-|–|to|and)\s*(\d{1,2})[\s-]*(?:years?|yrs?|year[\s-]olds?)\b/.exec(t) ?? /\bages?\s*(\d{1,2})\s*(?:-|–|to|and)\s*(\d{1,2})\b/.exec(t);
  if (range) {
    const [a, b] = [clamp(Number(range[1])), clamp(Number(range[2]))].sort((x, y) => x - y);
    return a >= 18 ? null : { min: a, max: b };
  }
  const from = /\bages?\s*(\d{1,2})\s*(?:\+|and up|and older)?/.exec(t);
  if (from && Number(from[1]) < 18) {
    const min = clamp(Number(from[1]));
    return { min, max: clamp(min + 4) };
  }
  if (/\btoddlers?\b/.test(t)) return { min: 1, max: 3 };
  if (/\bpre-?k\b|pre-?school/.test(t)) return { min: 3, max: 5 };
  if (/kindergart/.test(t)) return { min: 5, max: 6 };
  if (/\btweens?\b/.test(t)) return { min: 9, max: 12 };
  if (/\bteen(s|agers?)?\b/.test(t)) return { min: 13, max: 17 };
  if (isForLittleOnes(t)) return { min: 2, max: 5 };
  return isForKids(t) ? { min: 4, max: 8 } : null;
}

/** The reading age to give KDP: the one set on the book, else the one its audience describes. */
export function readingAgeOf(p: Pick<Project, "metadata" | "brief">): ReadingAge | null {
  if (p.metadata.readingAge !== undefined) return p.metadata.readingAge;
  // The audience is who the book is for; the topic can only add to it ("Kids mazes").
  return readingAgeFor(p.brief.audience) ?? (p.brief.audience.trim() ? null : readingAgeFor(`${p.brief.topic} ${p.metadata.title}`));
}
