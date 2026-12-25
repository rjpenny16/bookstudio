import type { Idea } from "./catalog";

/**
 * Books that sell around a date, and the last sensible day to upload them.
 * KDP says activity, coloring and low-content books can wait up to four weeks
 * for review (help topic GGE5T76TWKA85DJM), and gifts are bought ahead, so a
 * book should be on sale about six weeks before its day.
 */

const REVIEW_DAYS = 28;
const ON_SALE_DAYS = 42;

interface Season {
  id: string;
  label: string;
  /** The day it is for, in a given year. */
  day: (year: number) => Date;
  ideas: Idea[];
}

const on = (month: number, day: number) => (year: number) => new Date(Date.UTC(year, month - 1, day));
/** The nth weekday (0 is Sunday) of a month. */
const nth = (month: number, weekday: number, n: number) => (year: number) => {
  const first = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  return new Date(Date.UTC(year, month - 1, 1 + ((weekday - first + 7) % 7) + (n - 1) * 7));
};

/** Western Easter Sunday (the anonymous Gregorian algorithm). */
export function easter(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const g = Math.floor((8 * b + 13) / 25);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return new Date(Date.UTC(year, Math.floor(n / 31) - 1, (n % 31) + 1));
}

export const SEASONS: Season[] = [
  { id: "valentines", label: "Valentine's Day", day: on(2, 14), ideas: [{ topic: "Valentine's Day coloring book", audience: "kids ages 4-8" }, { topic: "I spy Valentine's Day", audience: "kids ages 2-5" }] },
  { id: "easter", label: "Easter", day: easter, ideas: [{ topic: "Easter activity book", audience: "kids ages 4-8" }, { topic: "Easter bunny coloring book", audience: "kids ages 3-5" }, { topic: "I spy Easter", audience: "kids ages 2-5" }] },
  { id: "mothers-day", label: "Mother's Day", day: nth(5, 0, 2), ideas: [{ topic: "flowers coloring book", audience: "moms" }, { topic: "gratitude journal for moms", audience: "moms" }] },
  { id: "fathers-day", label: "Father's Day", day: nth(6, 0, 3), ideas: [{ topic: "fishing log book", audience: "dads who fish" }, { topic: "large print sudoku", audience: "dads and grandfathers" }] },
  { id: "summer", label: "Summer vacation", day: on(6, 20), ideas: [{ topic: "ocean and beach activity book", audience: "kids ages 6-9" }, { topic: "travel word search", audience: "adults" }] },
  { id: "school", label: "Back to school", day: on(8, 20), ideas: [{ topic: "letter tracing workbook", audience: "preschoolers ages 3-5" }, { topic: "teacher planner", audience: "teachers" }] },
  { id: "halloween", label: "Halloween", day: on(10, 31), ideas: [{ topic: "Halloween coloring book", audience: "kids ages 4-8" }, { topic: "Halloween activity book", audience: "kids ages 6-9" }] },
  { id: "thanksgiving", label: "Thanksgiving", day: nth(11, 4, 4), ideas: [{ topic: "bold and easy autumn coloring book", audience: "adults and teens" }, { topic: "Thanksgiving activity book", audience: "kids ages 4-8" }] },
  { id: "christmas", label: "Christmas", day: on(12, 25), ideas: [{ topic: "Christmas coloring book", audience: "kids ages 4-8" }, { topic: "large print Christmas word search", audience: "seniors" }, { topic: "Christmas color by number", audience: "kids ages 5-8" }] },
  { id: "new-year", label: "New Year", day: on(1, 1), ideas: [{ topic: "undated weekly planner", audience: "busy adults" }, { topic: "gratitude journal", audience: "adults" }] },
];

export interface UpcomingSeason {
  id: string;
  label: string;
  date: Date;
  /** Last day to upload so it clears review and is on sale in time. */
  uploadBy: Date;
  ideas: Idea[];
}

/** The next seasons there is still time for, soonest deadline first. */
export function upcomingSeasons(now: Date, count = 3): UpcomingSeason[] {
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return SEASONS.flatMap((s) =>
    [now.getFullYear(), now.getFullYear() + 1, now.getFullYear() + 2].map((y) => {
      const date = s.day(y);
      return { id: s.id, label: s.label, date, uploadBy: new Date(date.getTime() - (REVIEW_DAYS + ON_SALE_DAYS) * 86400000), ideas: s.ideas };
    }),
  )
    .filter((s) => s.uploadBy.getTime() >= today)
    .sort((a, b) => a.uploadBy.getTime() - b.uploadBy.getTime())
    .slice(0, count);
}
