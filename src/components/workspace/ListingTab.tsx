"use client";

import { useState } from "react";
import { callAi, isModelOutput, modelRun } from "@/lib/ai/client";
import { KDP_CATEGORIES, matchCategory, resolveCategories, suggestCategories } from "@/lib/kdp/categories";
import { royaltyUsd } from "@/lib/kdp/geometry";
import { recommendPrice } from "@/lib/kdp/pricing";
import { keywordCandidates, packKeywords } from "@/lib/market/keywords";
import { LISTING } from "@/lib/kdp/rules";
import { cleanKeywords, validateListing } from "@/lib/metadata/validate";
import { READING_AGE, readingAgeOf } from "@/lib/kdp/readingAge";
import { aiUsage, DRAWINGS_NOTE } from "@/lib/preflight/aiUsage";
import { describeInterior, listingFacts, trimLabel } from "@/lib/quality";
import { isLowContent, type AiDisclosureLevel } from "@/lib/schema/project";
import { useProjectStore } from "@/lib/storage/store";
import { applyTitle } from "@/lib/agent/regenerateClient";
import type { TitleOption } from "@/lib/schema/project";


function trimTrailing(xs: string[]): string[] {
  const out = [...xs];
  while (out.length && !out[out.length - 1].trim()) out.pop();
  return out;
}

function Count({ n, max }: { n: number; max: number }) {
  return <span className={`counter${n > max ? " over" : ""}`}>{n}/{max}</span>;
}

export function ListingTab() {
  const project = useProjectStore((s) => s.project)!;
  const update = useProjectStore((s) => s.update);
  const replace = useProjectStore((s) => s.replace);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ kind: "info" | "fail"; text: string } | null>(null);
  const m = project.metadata;
  const n = project.interior.pages.length;
  const v = validateListing(m, project.bookType);
  const r = royaltyUsd(project.spec, n, m.listPriceUsd);
  const rec = recommendPrice(project.spec, n, { competitorPrices: project.market?.products.map((p) => p.price), suggested: m.listPriceUsd });
  const usage = aiUsage(project);
  const low = isLowContent(project.bookType);
  const age = readingAgeOf(project);
  const otherTitles = (project.brief.titleOptions ?? []).filter((o) => o.title !== m.title);

  /** Swap in a title named from the content; the title page and cover follow. */
  const chooseTitle = async (o: TitleOption) => {
    setBusy(true);
    setNote(null);
    try {
      const r = await applyTitle(project, o);
      replace({ ...r.project, updatedAt: new Date().toISOString() });
      setNote({ kind: "info", text: r.summary });
    } catch (e) {
      setNote({ kind: "fail", text: e instanceof Error ? e.message : String(e) });
    } finally {
      setBusy(false);
    }
  };
  const [kwNote, setKwNote] = useState("");
  const fillKeywords = () => {
    const pack = packKeywords({ title: m.title, subtitle: m.subtitle, candidates: keywordCandidates(project) });
    if (!pack.slots.length) {
      setKwNote("The title and subtitle already cover every keyword idea; add ideas on the Brief tab or set up market data.");
      return;
    }
    set((d) => void (d.keywords = pack.slots));
    const parts = [`Filled ${pack.slots.length} slot${pack.slots.length === 1 ? "" : "s"}.`];
    if (pack.covered.length) parts.push(`Already covered by the title: ${pack.covered.slice(0, 4).join(", ")}.`);
    if (pack.skipped.length) parts.push(`Left out: ${pack.skipped.slice(0, 4).map((s) => `${s.keyword} (${s.why})`).join(", ")}.`);
    if (pack.top && !pack.topInTitle) parts.push(`The most-searched phrase, "${pack.top.keyword}", isn't in the title or subtitle; consider working it in.`);
    setKwNote(parts.join(" "));
  };
  const ts = m.title.length + m.subtitle.length;
  const set = (fn: (d: typeof m) => void) =>
    update((d) => {
      fn(d.metadata);
    });

  const suggested = suggestCategories(listingFacts(project), 12);
  // Categories that fit this book first, then the rest of the known list.
  const categoryList = [...suggested, ...KDP_CATEGORIES.map((c) => c.path).filter((c) => !suggested.includes(c))];

  const generate = async () => {
    setBusy(true);
    setNote(null);
    try {
      const res = await callAi("listing", {
        topic: project.brief.topic || m.title || project.name,
        audience: project.brief.audience || "adults",
        bookType: project.bookType,
        angle: project.brief.angle,
        workingTitle: m.title || project.name,
        author: m.author,
        interiorSummary: describeInterior(project),
        pageCount: n,
        trim: trimLabel(project),
        keywordIdeas: project.brief.keywordIdeas.length ? project.brief.keywordIdeas : m.keywords,
        categoryOptions: suggested,
      });
      const L = res.output;
      update((d) => {
        d.metadata.title = L.title || d.metadata.title;
        d.metadata.subtitle = L.subtitle;
        d.metadata.description = L.description;
        d.metadata.keywords = cleanKeywords(L.keywords);
        const cats = resolveCategories(L.categories, suggested).categories;
        if (cats.length) d.metadata.categories = cats;
        if (isModelOutput(res.meta)) d.modelRuns.push(modelRun(res.meta, ["listing.title", "listing.description", "listing.keywords"]));
      });
      setNote({ kind: "info", text: `Drafted by ${res.meta.provider} (${res.meta.model}). Review every field before publishing. Suggested price: $${L.suggestedPriceUsd.toFixed(2)}.` });
    } catch (e) {
      setNote({ kind: "fail", text: e instanceof Error ? e.message : String(e) });
    } finally {
      setBusy(false);
    }
  };


  const keywords = [...m.keywords, ...Array(Math.max(0, LISTING.maxKeywords - m.keywords.length)).fill("")].slice(0, LISTING.maxKeywords);
  const disclosure = (key: "text" | "images" | "translation", label: string, detected: boolean) => (
    <div className="field">
      <label>
        {label}
        {detected && <span className="badge badge-info"> detected in provenance</span>}
        <select
          value={m.aiDisclosure[key]}
          onChange={(e) =>
            set((d) => {
              d.aiDisclosure[key] = e.target.value as AiDisclosureLevel;
              d.aiDisclosure.confirmed = false;
            })
          }
        >
          <option value="none">None</option>
          <option value="some">Some (AI-generated, with or without edits)</option>
          <option value="most">Most or all</option>
        </select>
      </label>
    </div>
  );

  return (
    <div className="split-aside">
      <div className="stack">
        <div className="card stack">
          <div className="row-between">
            <h2 style={{ margin: 0 }}>Book details</h2>
            <button className="btn btn-primary" onClick={generate} disabled={busy}>
              {busy && <span className="spinner" />} Draft listing with AI
            </button>
          </div>
          {note && <div className={`notice notice-${note.kind}`}>{note.text}</div>}
          <div className="field">
            <label>
              <span className="row-between">
                Title <Count n={ts} max={LISTING.maxTitleSubtitleChars} />
              </span>
              <input value={m.title} onChange={(e) => set((d) => void (d.title = e.target.value))} />
            </label>
            {otherTitles.length > 0 && (
              <div className="chip-list" aria-label="Other titles" style={{ marginTop: 6 }}>
                {otherTitles.map((o) => (
                  <button key={o.title} className="chip" title={o.why} disabled={busy} onClick={() => chooseTitle(o)}>
                    {o.title}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="field">
            <label>
              Subtitle
              <input value={m.subtitle} onChange={(e) => set((d) => void (d.subtitle = e.target.value))} />
            </label>
          </div>
          <div className="field-row">
            <div className="field">
              <label>
                Author / pen name
                <input value={m.author} onChange={(e) => set((d) => void (d.author = e.target.value))} />
              </label>
            </div>
            <div className="field">
              <label>
                Series (optional)
                <input value={m.series} onChange={(e) => set((d) => void (d.series = e.target.value))} />
              </label>
            </div>
            <div className="field">
              <label>
                Edition (optional)
                <input value={m.edition} onChange={(e) => set((d) => void (d.edition = e.target.value))} />
              </label>
            </div>
          </div>
          <div className="field">
            <label>
              <span className="row-between">
                Description <Count n={m.description.length} max={LISTING.maxDescriptionChars} />
              </span>
              <textarea rows={9} value={m.description} onChange={(e) => set((d) => void (d.description = e.target.value))} />
            </label>
          </div>
        </div>

        <div className="card stack">
          <h2 style={{ margin: 0 }}>Keywords & categories</h2>
          <p className="muted" style={{ margin: 0 }}>
            Seven backend keyword slots, up to {LISTING.maxKeywordChars} characters each. Do not repeat title words or use claims like "best seller" or "free".
          </p>
          <div className="grid grid-2">
            {keywords.map((k, i) => (
              <div className="field" key={i}>
                <label>
                  <span className="row-between">
                    Keyword {i + 1} <Count n={k.length} max={LISTING.maxKeywordChars} />
                  </span>
                  <input
                    value={k}
                    onChange={(e) =>
                      set((d) => {
                        const next = [...keywords];
                        next[i] = e.target.value;
                        d.keywords = trimTrailing(next);
                      })
                    }
                  />
                </label>
              </div>
            ))}
          </div>
          <div className="row">
            <button className="btn btn-sm" onClick={fillKeywords} data-testid="pack-keywords">
              {project.market?.keywords.length ? "Fill slots by search volume" : "Pack keyword ideas into the slots"}
            </button>
            <span className="field-hint">
              {project.market?.keywords.length ? `Uses ${project.market.keywords.length} measured search phrases (${project.market.source}), most-searched first, skipping words the title already has.` : "Skips words the title already has and shares slots between short phrases. Search volumes appear once a market data provider is set up."}
            </span>
          </div>
          {kwNote && <div className="notice notice-info" role="status" style={{ fontSize: 13 }}>{kwNote}</div>}
          <datalist id="kdp-categories">
            {categoryList.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
          <div className="grid grid-3">
            {[0, 1, 2].map((i) => (
              <div className="field" key={i}>
                <label>
                  Category {i + 1}
                  <input
                    list="kdp-categories"
                    value={m.categories[i] ?? ""}
                    onChange={(e) =>
                      set((d) => {
                        const c = [0, 1, 2].map((j) => d.categories[j] ?? "");
                        c[i] = e.target.value;
                        d.categories = trimTrailing(c);
                      })
                    }
                  />
                </label>
              </div>
            ))}
          </div>
          {m.categories.some((c) => c.trim() && !matchCategory(c)) && (
            <div className="notice notice-warn">
              Not a known Amazon Books category: {m.categories.filter((c) => c.trim() && !matchCategory(c)).join(", ")}. Pick one from the list.
            </div>
          )}
          <p className="field-hint">The list holds real Amazon Books categories, best fits first. KDP&apos;s picker shows them as e.g. &quot;Humor &amp; Entertainment › Puzzles &amp; Games › Sudoku&quot;; confirm the path there when you publish.</p>
        </div>

        <div className="card stack">
          <h2 style={{ margin: 0 }}>AI-generated content disclosure</h2>
          <p className="muted" style={{ margin: 0 }}>
            KDP requires you to disclose AI-generated text, images and translations, including cover art, even if you edited them afterward. AI-assisted work (you wrote it, AI helped edit or brainstorm) does not need disclosure.
          </p>
          <div className="grid grid-3">
            {disclosure("text", "Text", usage.text)}
            {disclosure("images", "Images", usage.images || usage.drawings)}
            {disclosure("translation", "Translations", false)}
          </div>
          {(usage.text || usage.images) && (
            <div className="notice notice-info">
              Provenance shows AI-generated content in: {[...usage.textSources, ...usage.imageSources].slice(0, 6).join(", ")}.
            </div>
          )}
          {usage.drawings && <div className="notice notice-info">{DRAWINGS_NOTE}</div>}
          <label className="check">
            <input type="checkbox" checked={m.aiDisclosure.confirmed} onChange={(e) => set((d) => void (d.aiDisclosure.confirmed = e.target.checked))} />
            <span>I have reviewed these answers and will give them to KDP.</span>
          </label>
        </div>
      </div>

      <aside className="stack sticky-aside">
        <div className="card stack">
          <h2 style={{ margin: 0 }}>Pricing (amazon.com)</h2>
          <div className="field">
            <label>
              List price (USD)
              <input type="number" min={0} step={0.01} value={m.listPriceUsd} onChange={(e) => set((d) => void (d.listPriceUsd = Number(e.target.value) || 0))} />
            </label>
          </div>
          <div className="grid grid-2">
            <div className="stat">
              <span className="stat-label">Print cost</span>
              <span className="stat-value">${r.printCost.toFixed(2)}</span>
            </div>
            <div className="stat">
              <span className="stat-label">Royalty ({Math.round(r.rate * 100)}%)</span>
              <span className="stat-value" style={{ color: r.royalty < 0 ? "var(--fail)" : undefined }}>
                ${r.royalty.toFixed(2)}
              </span>
            </div>
          </div>
          <div className={`notice ${rec.price === m.listPriceUsd ? "notice-pass" : "notice-info"}`} style={{ fontSize: 13 }} data-testid="price-recommendation">
            <strong>Recommended</strong> {rec.reason} Earns ${rec.royalty.toFixed(2)} a copy.
            {rec.price !== m.listPriceUsd && (
              <div style={{ marginTop: 6 }}>
                <button className="btn btn-sm" onClick={() => set((d) => void (d.listPriceUsd = rec.price))}>
                  Use ${rec.price.toFixed(2)}
                </button>
              </div>
            )}
          </div>
          <p className="field-hint" style={{ margin: 0 }}>
            Minimum price ${r.minListPrice.toFixed(2)}. 60% royalty at $9.99 and above, 50% below. {low ? "Expanded Distribution is not available for low-content books." : `Expanded Distribution royalty: $${r.expandedRoyalty.toFixed(2)}.`}
          </p>
        </div>
        <div className="card stack">
          <h2 style={{ margin: 0 }}>ISBN & content</h2>
          <div className="field">
            <label>
              ISBN
              <select value={m.isbn.kind} onChange={(e) => set((d) => void (d.isbn.kind = e.target.value as typeof m.isbn.kind))}>
                <option value="none">No ISBN {low ? "(low-content)" : ""}</option>
                <option value="kdp-free" disabled={low}>
                  Free KDP ISBN {low ? "(not for low-content)" : ""}
                </option>
                <option value="own">My own ISBN</option>
              </select>
            </label>
          </div>
          {m.isbn.kind === "own" && (
            <div className="field">
              <label>
                ISBN-13
                <input value={m.isbn.value} onChange={(e) => set((d) => void (d.isbn.value = e.target.value))} />
              </label>
            </div>
          )}
          <div className="field">
            <label>
              ASIN (once it&apos;s live)
              <input value={m.asin ?? ""} placeholder="e.g. B0D1234567" maxLength={10} onChange={(e) => set((d) => void (d.asin = e.target.value.trim().toUpperCase()))} />
            </label>
            <span className="field-hint">From the book&apos;s Amazon page or your KDP Bookshelf. Sales reports and rank history link to the book by it.</span>
          </div>
          <fieldset className="field" style={{ border: 0, padding: 0, margin: 0 }}>
            <legend style={{ padding: 0, fontWeight: 600, fontSize: 13 }}>Reading age</legend>
            <label className="check">
              <input type="checkbox" checked={age !== null} onChange={(e) => set((d) => void (d.readingAge = e.target.checked ? { min: 4, max: 8 } : null))} />
              This is a children&apos;s book
            </label>
            {age && (
              <div className="row">
                <input type="number" aria-label="Youngest reader" min={READING_AGE.min} max={age.max} value={age.min} style={{ width: 72 }} onChange={(e) => set((d) => void (d.readingAge = { ...age, min: Math.min(Number(e.target.value) || 0, age.max) }))} />
                to
                <input type="number" aria-label="Oldest reader" min={age.min} max={READING_AGE.max} value={age.max} style={{ width: 72 }} onChange={(e) => set((d) => void (d.readingAge = { ...age, max: Math.max(Number(e.target.value) || 0, age.min) }))} />
                years
              </div>
            )}
            <span className="field-hint">{age ? "KDP may leave a children's book without a reading age out of children's categories." : "Leave it off for adults."}</span>
          </fieldset>
          <label className="check">
            <input type="checkbox" checked={m.adultContent} onChange={(e) => set((d) => void (d.adultContent = e.target.checked))} /> Sexually explicit content (adult)
          </label>
          <span className="badge">{low ? "Low-content book" : "Not low-content"}</span>
        </div>
        <div className="card stack">
          <h2 style={{ margin: 0 }}>Checks</h2>
          {v.errors.length === 0 && v.warnings.length === 0 && <div className="notice notice-pass">Listing looks complete.</div>}
          {v.errors.map((e) => (
            <div key={e} className="notice notice-fail">
              {e}
            </div>
          ))}
          {v.warnings.map((w) => (
            <div key={w} className="notice notice-warn">
              {w}
            </div>
          ))}
          {v.cleanable && (
            <button className="btn btn-sm" onClick={() => set((d) => void (d.keywords = cleanKeywords(d.keywords)))}>
              Clean up keywords
            </button>
          )}
        </div>
      </aside>
    </div>
  );
}
