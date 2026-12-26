"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { focusHeading } from "../../lib/focusHeading";
import { MAIN_CONTENT_ID } from "../../lib/mainContent";

/** How long a slow page may take to show its heading. */
const HEADING_WAIT_MS = 10_000;

const READER_ACTS = ["pointerdown", "keydown"] as const;

/** A step, a field or a dialog that put focus in its own place keeps it. */
function pageHasFocus(): boolean {
  const active = document.activeElement;
  return Boolean(
    active?.closest('[aria-modal="true"]') ||
    document.getElementById(MAIN_CONTENT_ID)?.contains(active),
  );
}

function focusHeadingWhenShown(): () => void {
  if (pageHasFocus() || focusHeading()) return () => {};

  const stop = () => {
    observer.disconnect();
    window.clearTimeout(timer);
    READER_ACTS.forEach((type) => window.removeEventListener(type, stop, true));
  };
  const observer = new MutationObserver(() => {
    if (pageHasFocus() || focusHeading()) stop();
  });
  const timer = window.setTimeout(stop, HEADING_WAIT_MS);
  observer.observe(document.body, { childList: true, subtree: true });
  READER_ACTS.forEach((type) => window.addEventListener(type, stop, true));
  return stop;
}

/**
 * Moves focus to the new page's heading, so a screen reader starts there. A
 * link to a place on the page moves its own focus. Back and Forward return the
 * reader to their old place, and focus on the heading would send the next Tab
 * to the top, so only a step of the create flow takes it then.
 */
export default function PageFocus() {
  const pathname = usePathname();
  const shownPathRef = useRef(pathname);
  const historyPathRef = useRef<string | null>(null);

  useEffect(() => {
    const onPopState = () => {
      historyPathRef.current = window.location.pathname;
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    if (shownPathRef.current === pathname) return;
    shownPathRef.current = pathname;
    const cameByHistory = historyPathRef.current === pathname;
    historyPathRef.current = null;
    if (window.location.hash) return;
    if (cameByHistory && !pathname.startsWith("/create")) return;
    return focusHeadingWhenShown();
  }, [pathname]);

  return null;
}
