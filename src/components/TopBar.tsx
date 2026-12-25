"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useRunnerState } from "@/lib/inbox/runnerState";
import { syncBackups } from "@/lib/storage/backupSync";
import { requestPersistence } from "@/lib/storage/mirror";

const NAV = [
  { href: "/", label: "Make a book" },
  { href: "/autopilot", label: "Autopilot chat" },
  { href: "/new", label: "Blank project" },
  { href: "/inbox", label: "Phone inbox" },
  { href: "/research", label: "Research boards" },
  { href: "/schedule", label: "Release planner" },
  { href: "/tools", label: "KDP calculators" },
  { href: "/sales", label: "Sales reports" },
  { href: "/settings", label: "Settings" },
];

/** Three books on a shelf, the last one leaning. */
function Mark() {
  return (
    <svg className="brand-mark" viewBox="0 0 26 24" width="26" height="24" aria-hidden>
      <path d="M1 2h6v20H1zM9 6h5v16H9z" />
      <path d="M15.5 5.6l5-1.5 5 16.4-5 1.5z" />
    </svg>
  );
}

/** Links to every page. They fold behind a Menu button on narrow screens, and inside a book, where the book's own tabs need the room. */
export function TopBar() {
  const pathname = usePathname();
  const runner = useRunnerState();
  const inBook = pathname.startsWith("/projects");
  const [open, setOpen] = useState(false);
  const [openedAt, setOpenedAt] = useState(pathname);
  // Projects live in this browser's storage: ask it not to clear them when space runs low, and make sure the backup has them.
  useEffect(() => {
    void requestPersistence();
    void syncBackups();
  }, []);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  if (openedAt !== pathname) {
    setOpenedAt(pathname);
    setOpen(false);
  }
  const active = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  return (
    <nav className={`topbar${inBook ? " in-book" : ""}${open ? " open" : ""}`} aria-label="Main">
      <Link href="/" className="brand" aria-label="BookStudio home">
        <Mark />
        <span className="brand-name">BookStudio</span>
      </Link>
      <button className="btn btn-sm menu-toggle" aria-expanded={open} aria-controls="main-nav" onClick={() => setOpen(!open)}>
        {open ? "Close" : "Menu"}
      </button>
      <div id="main-nav" className="nav-links">
        {NAV.map((it) => (
          <Link key={it.href} href={it.href} className="nav-link" aria-current={active(it.href) ? "page" : undefined}>
            {it.label}
            {it.href === "/inbox" && runner.building && (
              <span className="badge badge-accent" title={`Building "${runner.building}"`}>
                building
              </span>
            )}
          </Link>
        ))}
        <p className="nav-foot">Your books stay on your computer. BookStudio is open source.</p>
      </div>
    </nav>
  );
}
