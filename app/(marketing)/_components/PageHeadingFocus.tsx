"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { MAIN_CONTENT_ID } from "../../../lib/mainContent";

/** Outlives this layout, which unmounts while Profile or Create is open. */
let firstPageSeen = false;

function openedByTheDocument(pathname: string): boolean {
  if (firstPageSeen) return false;
  const [load] = performance.getEntriesByType("navigation");
  return !load || new URL(load.name).pathname === pathname;
}

/**
 * Moves focus to the new page's heading after a link changes the page. The
 * header and footer stay mounted, so focus would otherwise stay on the link.
 * Back and Forward, a first load and links to a heading (`HashScroll`) are
 * left alone.
 */
export default function PageHeadingFocus() {
  const pathname = usePathname();
  const shownPath = useRef<string | null>(null);
  const historyPath = useRef<string | null>(null);

  useEffect(() => {
    const onPopState = () => {
      historyPath.current = window.location.pathname;
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    const leaveFocus =
      shownPath.current === pathname ||
      openedByTheDocument(pathname) ||
      historyPath.current === pathname ||
      window.location.hash !== "";
    firstPageSeen = true;
    shownPath.current = pathname;
    historyPath.current = null;
    if (leaveFocus) return;
    const heading = document
      .getElementById(MAIN_CONTENT_ID)
      ?.querySelector("h1");
    if (!heading) return;
    heading.tabIndex = -1;
    heading.classList.add("outline-none");
    heading.focus({ preventScroll: true });
  }, [pathname]);

  return null;
}
