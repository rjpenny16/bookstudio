"use client";

import { useEffect } from "react";
import { DYE_KEY, type Dye } from "./dye";

/** Color the whole studio for the book on screen, and remember it for pages that have no book of their own. */
export function useDye(dye: Dye | null) {
  const stage = dye?.stage;
  const ink = dye?.ink;
  useEffect(() => {
    if (!stage || !ink) return;
    const root = document.documentElement.style;
    root.setProperty("--dye", stage);
    root.setProperty("--dye-ink", ink);
    try {
      localStorage.setItem(DYE_KEY, JSON.stringify({ stage, ink }));
    } catch {}
  }, [stage, ink]);
}
