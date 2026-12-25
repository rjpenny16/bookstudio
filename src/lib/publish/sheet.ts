import { ebookRoyalty } from "@/lib/kdp/ebook";
import { royaltyUsd } from "@/lib/kdp/geometry";
import { readingAgeOf } from "@/lib/kdp/readingAge";
import { ROYALTY_US } from "@/lib/kdp/rules";
import { FILL_IN_TYPES } from "@/lib/kdp/rules-ebook";
import { aiUsage, DRAWINGS_NOTE } from "@/lib/preflight/aiUsage";
import { measuredEbookMb } from "@/lib/preflight/ebook";
import { editionOf, FORMAT_LABEL, formatIsbn, formatPrice } from "@/lib/schema/formats";
import { hardcoverSpec } from "@/lib/schema/hardcover";
import { isLowContent, type FormatKind, type InteriorInk, type Paper, type Project } from "@/lib/schema/project";
import { styleOf } from "@/lib/generators/style";

/**
 * Everything KDP asks for, in the order its setup pages ask for it, with the
 * answer for this book. The Upload tab shows it next to KDP with a copy button
 * per field, and the package carries it as a text file.
 *
 * Sources: https://kdp.amazon.com/en_US/help/topic/G73MVSZ5P69VVCN6 (the three
 * setup pages), G201506310 (reading age), GGE5T76TWKA85DJM (low-content books).
 */

/** A file KDP asks for, and which one of ours it is. */
export type SheetFile = "interior" | "cover" | "epub" | "kindle-cover";
/** Where in BookStudio a field is edited. */
export type SheetSource = "review" | "listing" | "interior" | "cover" | "export";

export interface SheetField {
  id: string;
  /** The field as KDP names it. */
  label: string;
  /** What to type, or which option to pick. Empty when it stays empty on KDP. */
  value: string;
  /** "text" is pasted, "choice" is picked on the form, "file" is uploaded. */
  kind: "text" | "choice" | "file";
  file?: SheetFile;
  hint?: string;
  /** Why this field can't be filled in yet. */
  missing?: string;
  /** Where to change it. */
  source?: SheetSource;
}

export interface SheetPage {
  id: "details" | "content" | "pricing";
  title: string;
  fields: SheetField[];
}

const money = (n: number) => `$${n.toFixed(2)}`;

export function inkAndPaper(ink: InteriorInk, paper: Paper): string {
  if (ink === "black") return `Black & white interior with ${paper} paper`;
  return `${ink === "premium-color" ? "Premium" : "Standard"} color interior with white paper`;
}

const BRAND = /\b(co|company|press|publishing|publications|publishers?|books?|studios?|house|llc|inc|ltd|media|prints?|paper|designs?)\b\.?$/i;

/** KDP asks for a first and a last name. A brand has neither, so all of it goes in the last-name box. */
export function authorName(author: string): { first: string; last: string; brand: boolean } {
  const name = author.trim().replace(/\s+/g, " ");
  const cut = name.lastIndexOf(" ");
  if (cut < 0 || BRAND.test(name)) return { first: "", last: name, brand: true };
  return { first: name.slice(0, cut), last: name.slice(cut + 1), brand: false };
}

function detailsPage(p: Project, format: FormatKind): SheetPage {
  const m = p.metadata;
  const low = isLowContent(p.bookType);
  const age = readingAgeOf(p);
  const author = authorName(m.author);
  const fields: SheetField[] = [
    { id: "language", label: "Language", value: m.language || "English", kind: "choice" },
    { id: "title", label: "Book title", value: m.title, kind: "text", source: "listing", missing: m.title.trim() ? undefined : "Give the book a title.", hint: "Can't be changed once the book is published." },
    { id: "subtitle", label: "Subtitle", value: m.subtitle, kind: "text", source: "listing" },
  ];
  if (m.series.trim()) fields.push({ id: "series", label: "Series", value: m.series, kind: "text", source: "listing", hint: "Choose \"Add series\", then \"Create a new series\" or pick the one you already have." });
  if (m.edition.trim()) fields.push({ id: "edition", label: "Edition number", value: m.edition, kind: "text", source: "listing" });
  if (!author.brand) fields.push({ id: "author-first", label: "Author first name", value: author.first, kind: "text", source: "listing" });
  fields.push(
    {
      id: "author-last",
      label: "Author last name",
      value: author.last,
      kind: "text",
      source: "listing",
      missing: author.last ? undefined : "Add an author or pen name.",
      hint: author.brand ? "A pen name or brand with one part goes in the last-name box; leave the first name empty." : undefined,
    },
    { id: "description", label: "Description", value: m.description, kind: "text", source: "listing", missing: m.description.trim() ? undefined : "Write a description." },
    { id: "rights", label: "Publishing rights", value: "I own the copyright and I hold the necessary publishing rights", kind: "choice" },
    { id: "explicit", label: "Sexually explicit images or title", value: m.adultContent ? "Yes" : "No", kind: "choice", source: "listing" },
    {
      id: "reading-age",
      label: "Reading age",
      value: age ? `Minimum ${age.min}, maximum ${age.max === 18 ? "18+" : age.max}` : "",
      kind: "choice",
      source: "listing",
      hint: age ? "Without it, KDP may leave the book out of children's categories and searches by age." : "Leave it empty: this book isn't for children.",
    },
    { id: "marketplace", label: "Primary marketplace", value: "Amazon.com", kind: "choice" },
  );
  const categories = m.categories.filter((c) => c.trim());
  if (!categories.length) fields.push({ id: "category-1", label: "Categories", value: "", kind: "choice", source: "listing", missing: "Pick up to three categories." });
  categories.slice(0, 3).forEach((c, i) => fields.push({ id: `category-${i + 1}`, label: `Category ${i + 1}`, value: c, kind: "choice", source: "listing" }));
  if (format !== "ebook") {
    fields.push({
      id: "low-content",
      label: "Low-content box",
      value: low ? "Tick it" : "Leave it unticked",
      kind: "choice",
      hint: low ? "KDP rejects notebooks, journals, planners and log books that don't have it ticked." : "Puzzle, coloring and activity books aren't low-content.",
    });
    if (styleOf(p).largePrint) fields.push({ id: "large-print", label: "Large-print box", value: "Tick it", kind: "choice", hint: "If KDP shows one next to the low-content box." });
  }
  const keywords = m.keywords.filter((k) => k.trim());
  if (!keywords.length) fields.push({ id: "keyword-1", label: "Keywords", value: "", kind: "text", source: "listing", missing: "Fill the seven keyword boxes." });
  keywords.forEach((k, i) => fields.push({ id: `keyword-${i + 1}`, label: `Keyword ${i + 1}`, value: k, kind: "text", source: "listing" }));
  if (format === "ebook") fields.push({ id: "release", label: "Pre-order", value: "I am ready to release my book now", kind: "choice" });
  else {
    fields.push({ id: "published", label: "Publication date", value: "", kind: "choice", hint: "Leave it empty for a new book." });
    if (!low) fields.push({ id: "release", label: "Release date", value: "Release my book for sale now", kind: "choice" });
  }
  return { id: "details", title: format === "ebook" ? "Kindle eBook Details" : `${FORMAT_LABEL[format]} Details`, fields };
}

const DISCLOSED = {
  text: { some: "Some sections", most: "Entire work" },
  images: { some: "One or a few AI-generated images", most: "Many AI-generated images" },
  translation: { some: "Some sections", most: "Entire work" },
} as const;

/** KDP's question and its three follow-ups, answered from the disclosure on the Listing tab. */
function disclosureFields(p: Project): SheetField[] {
  const d = p.metadata.aiDisclosure;
  const any = d.text !== "none" || d.images !== "none" || d.translation !== "none";
  const missing = d.confirmed ? undefined : "Confirm these answers on Review & Publish.";
  const out: SheetField[] = [
    { id: "ai", label: "Did you use AI tools in creating texts, images or translations?", value: any ? "Yes" : "No", kind: "choice", source: "review", missing, hint: aiUsage(p).drawings ? DRAWINGS_NOTE : undefined },
  ];
  if (any)
    for (const k of ["text", "images", "translation"] as const)
      out.push({
        id: `ai-${k}`,
        label: `AI ${k === "text" ? "texts" : k === "images" ? "images" : "translations"}`,
        value: d[k] === "none" ? "None" : DISCLOSED[k][d[k]],
        kind: "choice",
        source: "listing",
        hint: d[k] === "none" ? undefined : "Pick the closest option KDP offers, with minimal editing if you left the draft as it was, and name the tool you used.",
      });
  return out;
}

function contentPage(p: Project, format: FormatKind): SheetPage {
  if (format === "ebook")
    return {
      id: "content",
      title: "Kindle eBook Content",
      fields: [
        { id: "drm", label: "Digital Rights Management", value: "Your choice", kind: "choice", hint: "It can't be changed after publishing." },
        { id: "manuscript", label: "Manuscript", value: "book.epub", kind: "file", file: "epub", source: "export" },
        { id: "cover", label: "Kindle eBook cover", value: "Upload a cover you already have", kind: "file", file: "kindle-cover", source: "export" },
        ...disclosureFields(p),
        { id: "preview", label: "Kindle eBook preview", value: "Launch Previewer and look at every page", kind: "choice" },
        { id: "isbn", label: "Kindle eBook ISBN", value: "", kind: "choice", hint: "Leave it empty. A Kindle eBook doesn't need one." },
      ],
    };
  const spec = format === "hardcover" ? hardcoverSpec(p) : p.spec;
  const low = isLowContent(p.bookType);
  const isbn = formatIsbn(p, format);
  const fields: SheetField[] = [
    isbn.kind === "own"
      ? { id: "isbn", label: "Print ISBN: use my own", value: isbn.value, kind: "text", source: "listing", missing: isbn.value.trim() ? undefined : "Enter your ISBN on the Listing tab.", hint: "The imprint must match the one the ISBN was bought under." }
      : low
        ? { id: "isbn", label: "Print ISBN", value: "Publish without an ISBN", kind: "choice", hint: "KDP doesn't give free ISBNs to low-content books, and they don't need one." }
        : { id: "isbn", label: "Print ISBN", value: "Get a free KDP ISBN", kind: "choice", hint: format === "hardcover" ? "The hardcover needs its own; don't reuse the paperback's." : undefined },
    { id: "ink", label: "Ink and paper type", value: inkAndPaper(spec.ink, spec.paper), kind: "choice", source: "interior" },
    { id: "trim", label: "Trim size", value: `${spec.widthIn} x ${spec.heightIn} in`, kind: "choice", source: "interior", hint: "Choose \"Select a different size\" if it isn't the one shown." },
    { id: "bleed", label: "Bleed settings", value: spec.bleed ? "Bleed (PDF only)" : "No bleed", kind: "choice", source: "interior" },
    { id: "finish", label: `${FORMAT_LABEL[format]} cover finish`, value: spec.coverFinish === "glossy" ? "Glossy" : "Matte", kind: "choice", source: "interior" },
    { id: "manuscript", label: "Manuscript", value: "interior.pdf", kind: "file", file: "interior", source: "interior" },
    { id: "cover", label: "Book cover: upload a cover you already have", value: "cover.pdf", kind: "file", file: "cover", source: "cover" },
    {
      id: "barcode",
      label: "\"This cover includes a barcode\" box",
      value: p.cover.barcode === "own" ? "Tick it" : "Leave it unticked",
      kind: "choice",
      source: "cover",
      hint: p.cover.barcode === "own" ? undefined : "KDP prints one in the empty corner of the back cover.",
    },
    ...disclosureFields(p),
    { id: "preview", label: "Book preview", value: "Launch Previewer, look at every page, then Approve", kind: "choice", hint: "KDP doesn't let you go on without it." },
  ];
  return { id: "content", title: `${FORMAT_LABEL[format]} Content`, fields };
}

function pricingPage(p: Project, format: FormatKind): SheetPage {
  const price = formatPrice(p, format);
  const priced = price != null && price > 0;
  const low = isLowContent(p.bookType);
  const fields: SheetField[] = [];
  if (format === "ebook") fields.push({ id: "select", label: "KDP Select", value: "Your choice", kind: "choice", hint: "90 days in Kindle Unlimited, during which the eBook can't be sold anywhere else." });
  fields.push({ id: "territories", label: "Territories", value: "All territories (worldwide rights)", kind: "choice", hint: "Right when you own everything in the book." }, { id: "price-market", label: "Primary marketplace", value: "Amazon.com", kind: "choice" });
  if (format === "ebook") {
    const e = editionOf(p, "ebook");
    const r = ebookRoyalty(price ?? 0, measuredEbookMb(p) ?? 0);
    const plan = e.royaltyPlan ?? r.best;
    fields.push(
      { id: "plan", label: "Royalty plan", value: `${plan}%`, kind: "choice", source: "export" },
      { id: "price", label: "List price", value: priced ? price.toFixed(2) : "", kind: "text", source: "export", missing: priced ? undefined : "Set the eBook's price on the Export tab." },
    );
  } else {
    const spec = format === "hardcover" ? hardcoverSpec(p) : p.spec;
    const r = royaltyUsd(spec, p.interior.pages.length, price ?? 0);
    const tooLow = priced && price < r.minListPrice;
    const t = ROYALTY_US.thresholdUsd;
    const raise = priced && price < t && t - price <= 3 ? ` At ${money(t)} KDP pays ${ROYALTY_US.highRate * 100}% instead of ${ROYALTY_US.lowRate * 100}%, about ${money(royaltyUsd(spec, p.interior.pages.length, t).royalty)} a copy.` : "";
    fields.push({
      id: "price",
      label: "List price (USD)",
      value: priced ? price.toFixed(2) : "",
      kind: "text",
      source: format === "hardcover" ? "export" : "listing",
      missing: !priced ? "Set a price." : tooLow ? `KDP's minimum for this book is ${money(r.minListPrice)}.` : undefined,
      hint: priced && !tooLow ? `KDP should show ${money(r.printCost)} to print and about ${money(r.royalty)} for you per copy.${raise} Other countries' prices fill themselves in.` : undefined,
    });
    if (format === "paperback")
      fields.push({
        id: "expanded",
        label: "Expanded Distribution",
        value: "Leave it off",
        kind: "choice",
        hint: low ? "Low-content books can't use it." : r.expandedRoyalty > 0 ? `It sells to other bookstores at 40%: about ${money(r.expandedRoyalty)} a copy. You can turn it on later.` : "At this price you would earn nothing on those sales.",
      });
  }
  if (format !== "ebook") fields.push({ id: "proof", label: "Request a printed proof", value: "Worth it for your first book of a kind", kind: "choice", hint: "You pay for printing and postage, and see the real paper, ink and cover before anyone else does." });
  return { id: "pricing", title: format === "ebook" ? "Kindle eBook Pricing" : `${FORMAT_LABEL[format]} Rights & Pricing`, fields };
}

export function publishSheet(p: Project, format: FormatKind): SheetPage[] {
  return [detailsPage(p, format), contentPage(p, format), pricingPage(p, format)];
}

/** Fields that still need an answer before the form can be filled in. */
export const openFields = (pages: SheetPage[]): SheetField[] => pages.flatMap((s) => s.fields.filter((f) => f.missing));

/** What to say about how long KDP takes. Its own pages warn that activity and low-content books wait longer. */
export function reviewTime(p: Project): string {
  const slow = isLowContent(p.bookType) || p.bookType === "coloring" || p.bookType === "activity" || p.bookType === "puzzle";
  return slow ? "Amazon says coloring, puzzle, activity and low-content books can wait 3 to 4 weeks for review, so submit seasonal books early." : "Amazon reviews the book before it goes on sale.";
}

/** The sheet as plain text, for the package. */
export function sheetText(p: Project, formats: FormatKind[]): string {
  const line = (f: SheetField) => {
    const value = f.missing ? `(${f.missing})` : f.value || "(leave empty)";
    const block = value.includes("\n") || value.length > 90;
    return `${f.label}:${block ? "\n" : " "}${value}${f.hint ? `\n  Note: ${f.hint}` : ""}`;
  };
  return formats
    .flatMap((format) => publishSheet(p, format).map((s) => `${s.title.toUpperCase()}\n${"-".repeat(s.title.length)}\n${s.fields.map(line).join("\n")}\n`))
    .concat(!FILL_IN_TYPES.includes(p.bookType) || !formats.includes("ebook") ? [] : ["Readers can't write in a Kindle eBook: say so in its description.\n"])
    .join("\n");
}
