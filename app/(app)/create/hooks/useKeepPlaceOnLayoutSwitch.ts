"use client";

import { useEffect } from "react";

const LAYOUT_QUERIES = [
  "(min-width: 440px)",
  "(min-width: 640px)",
  "(min-width: 1024px)",
] as const;

function keepPlaceKeyForElement(el: HTMLElement): string | null {
  return (
    el.getAttribute("data-card-id") ??
    el.getAttribute("data-keep-place-id") ??
    el.textContent?.trim().slice(0, 80) ??
    null
  );
}

function firstKeepPlaceElement(
  root: HTMLElement,
  itemSelector: string,
): HTMLElement | undefined {
  const rootTop = root.getBoundingClientRect().top;
  const items = [...root.querySelectorAll<HTMLElement>(itemSelector)];
  return (
    items.find((item) => item.getBoundingClientRect().bottom > rootTop + 8) ??
    items[0]
  );
}

/**
 * Keep the first in-view chip, card, or heading in view when a create-flow
 * layout breakpoint flips (440 / 640 / 1024).
 *
 * Capture runs while the current layout is stable (mount + scroll). Breakpoint
 * restore uses that key — never a key recaptured after CSS has already flipped.
 */
export function useKeepPlaceOnLayoutSwitch({
  enabled,
  scrollSelector,
  itemSelector,
}: {
  enabled: boolean;
  scrollSelector: string;
  itemSelector: string;
}): void {
  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;

    const media = LAYOUT_QUERIES.map((query) => window.matchMedia(query));
    let anchorKey: string | null = null;

    const scrollRoot = (): HTMLElement | null =>
      document.querySelector<HTMLElement>(scrollSelector);

    const capture = () => {
      const root = scrollRoot();
      if (!root) {
        anchorKey = null;
        return;
      }
      const firstVisible = firstKeepPlaceElement(root, itemSelector);
      anchorKey = firstVisible ? keepPlaceKeyForElement(firstVisible) : null;
    };

    const restore = () => {
      const key = anchorKey;
      if (!key) return;
      const root = scrollRoot();
      if (!root) return;
      const items = [...root.querySelectorAll<HTMLElement>(itemSelector)];
      const match = items.find((item) => keepPlaceKeyForElement(item) === key);
      match?.scrollIntoView({ block: "nearest" });
    };

    const onBreakpointChange = () => {
      restore();
      requestAnimationFrame(() => {
        capture();
      });
    };

    capture();
    for (const mq of media) {
      mq.addEventListener("change", onBreakpointChange);
    }
    const root = scrollRoot();
    // Capturing, because on Decisions a column in the root is what scrolls.
    const listen = { passive: true, capture: true };
    root?.addEventListener("scroll", capture, listen);

    return () => {
      for (const mq of media) {
        mq.removeEventListener("change", onBreakpointChange);
      }
      root?.removeEventListener("scroll", capture, listen);
    };
  }, [enabled, itemSelector, scrollSelector]);
}
