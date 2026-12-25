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
 * Moves focus to the new page's heading after a link, Back or Forward, so a
 * screen reader starts there. A link to a place on the page moves its own focus.
 */
export default function PageFocus() {
  const pathname = usePathname();
  const shownPathRef = useRef(pathname);

  useEffect(() => {
    if (shownPathRef.current === pathname) return;
    shownPathRef.current = pathname;
    if (window.location.hash) return;
    return focusHeadingWhenShown();
  }, [pathname]);

  return null;
}
