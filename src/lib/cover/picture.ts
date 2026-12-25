import { MUTED, type ToneColors } from "@/lib/art/elements";
import { subjectsOf, themesFor, themesOf, type Subject, type Theme } from "@/lib/art/themes";
import { isActivity } from "@/lib/generators/activities";
import type { Project } from "@/lib/schema/project";

/** What a cover draws: the same subjects as the pages inside, colored in. */
export interface CoverPicture {
  /** Theme ids from the art library. */
  themes: string[];
  /** Intricate ornament instead of friendly scenes. */
  detailed: boolean;
  /** What the book is about, to pick its star ("Fox Coloring Book" gets the fox). */
  topic: string;
}

/** The pictures inside the book, or ones that suit its topic when it has none of its own. */
export function coverPicture(project: Project): CoverPicture {
  const topic = `${project.metadata.title} ${project.brief.topic}`.trim() || project.name;
  const themes: string[] = [];
  let detailed = false;
  for (const { config } of project.interior.sections) {
    if (!isActivity(config) || !("themes" in config)) continue;
    themes.push(...config.themes.filter((t) => !themes.includes(t)));
    if (config.kind === "coloring-pages" && config.style === "detailed") detailed = true;
  }
  return { themes: themes.length ? themes : themesFor(topic, false).map((t) => t.id), detailed, topic };
}

export const pictureThemes = (p: CoverPicture | undefined, title: string): Theme[] => (p ? themesOf(p.themes) : themesFor(title, false));

const stem = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "").replace(/(ies|y|s)$/, "");

/** The book's subjects, stars first: what the topic names, then what the theme is best known for. */
export const stars = (themes: Theme[], topic: string): Subject[] => ranked(themes, topic).map((x) => x.s);

/** Who may go on the front: the subjects the topic names ("Fox Coloring Book"), or the theme's three best known. */
export function leads(themes: Theme[], topic: string): Subject[] {
  const all = ranked(themes, topic);
  const named = all.filter((x) => x.r < 0);
  return (named.length ? named : all.slice(0, 3)).map((x) => x.s);
}

function ranked(themes: Theme[], topic: string): { s: Subject; r: number }[] {
  const words = topic.split(/\s+/).map(stem).filter((w) => w.length > 2);
  const known = themes.map((t) => t.examples.split(/,| and /).map(stem));
  const rank = (s: Subject) => {
    const names = [stem(s.key), stem(s.name)];
    if (words.some((w) => names.includes(w))) return -1;
    const at = known.flatMap((list) => list.map((k, i) => (names.some((n) => n.length > 2 && k.endsWith(n)) ? i : 99)));
    return Math.min(99, ...at);
  };
  return subjectsOf(themes)
    .map((s, i) => ({ s, r: rank(s), i }))
    .sort((a, b) => a.r - b.r || a.i - b.i);
}

/** Colors for ornament on a cover: a warm, rich set that holds together on any background. */
export const JEWEL: ToneColors = {
  ...MUTED,
  main: "#f2a274", petal: "#e98a9c", petal2: "#f6cb73", accent: "#d9586c", accent2: "#5aa3b5", center: "#f3b33d", sun: "#f6cb73", light: "#fdeede", leaf: "#83b38a", stem: "#5d8f6b", blush: "#f3b9b4",
  water: "#7fbccb", sky: "#cde6ea",
};
