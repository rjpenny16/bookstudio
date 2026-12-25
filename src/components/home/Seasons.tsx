"use client";

import { useState } from "react";
import type { Idea } from "@/lib/agent/catalog";
import { upcomingSeasons } from "@/lib/agent/seasons";

const day = (d: Date) => d.toLocaleDateString(undefined, { month: "long", day: "numeric", timeZone: "UTC" });

/** The next holidays there is still time to publish for. Render in the browser only: it depends on today's date. */
export function Seasons({ onIdea }: { onIdea: (idea: Idea) => void }) {
  const [now] = useState(() => new Date());
  return (
    <section aria-labelledby="seasons">
      <h2 id="seasons">Still time for</h2>
      <div className="season-grid">
        {upcomingSeasons(now).map((s) => (
          <div key={s.id} className="season">
            <h3>{s.label}</h3>
            <p title="Allows four weeks for Amazon's review and six weeks on sale before the day">Upload by {day(s.uploadBy)}</p>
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
