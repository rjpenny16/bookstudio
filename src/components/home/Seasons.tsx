"use client";

import { useState } from "react";
import type { Idea } from "@/lib/agent/catalog";
import { upcomingSeasons } from "@/lib/agent/seasons";

const day = (d: Date) => d.toLocaleDateString(undefined, { month: "long", day: "numeric", timeZone: "UTC" });

/** The next holidays there is still time to publish for. Render in the browser only: it depends on today's date. */
export function Seasons({ onIdea }: { onIdea: (idea: Idea) => void }) {
  const [now] = useState(() => new Date());
  return (
    <section className="card stack" aria-labelledby="seasons" style={{ marginBottom: 28 }}>
      <div>
        <h2 id="seasons" style={{ margin: 0 }}>
          Still time for
        </h2>
        <p className="muted" style={{ margin: "4px 0 0", fontSize: 13 }}>
          Upload by the date shown to allow four weeks for Amazon&apos;s review and six weeks on sale before the day.
        </p>
      </div>
      <div className="season-grid">
        {upcomingSeasons(now).map((s) => (
          <div key={s.id} className="stack" style={{ gap: 6 }}>
            <strong>
              {s.label} <span className="muted" style={{ fontWeight: 500 }}>upload by {day(s.uploadBy)}</span>
            </strong>
            <div className="chip-list">
              {s.ideas.map((i) => (
                <button type="button" key={i.topic + i.audience} className="chip" title={`For ${i.audience}`} onClick={() => onIdea(i)}>
                  {i.topic}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
