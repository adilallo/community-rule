"use client";

import { useEffect } from "react";

const LAYOUT_QUERIES = [
  "(min-width: 440px)",
  "(min-width: 640px)",
  "(min-width: 1024px)",
] as const;

/**
 * Keep the first in-view chip, card, or heading in view when a create-flow
 * layout breakpoint flips (440 / 640 / 1024).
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
      const rootTop = root.getBoundingClientRect().top;
      const items = [
        ...root.querySelectorAll<HTMLElement>(itemSelector),
      ];
      const firstVisible =
        items.find((item) => item.getBoundingClientRect().bottom > rootTop + 8) ??
        items[0];
      if (!firstVisible) {
        anchorKey = null;
        return;
      }
      anchorKey =
        firstVisible.getAttribute("data-card-id") ??
        firstVisible.getAttribute("data-keep-place-id") ??
        firstVisible.textContent?.trim().slice(0, 80) ??
        null;
    };

    const restore = () => {
      const key = anchorKey;
      if (!key) return;
      const root = scrollRoot();
      if (!root) return;
      const items = [
        ...root.querySelectorAll<HTMLElement>(itemSelector),
      ];
      const match = items.find((item) => {
        const id =
          item.getAttribute("data-card-id") ??
          item.getAttribute("data-keep-place-id") ??
          item.textContent?.trim().slice(0, 80);
        return id === key;
      });
      match?.scrollIntoView({ block: "nearest" });
    };

    const onChange = () => {
      restore();
    };

    capture();
    for (const mq of media) {
      mq.addEventListener("change", onChange);
    }
    const root = scrollRoot();
    root?.addEventListener("scroll", capture, { passive: true });
    window.addEventListener("resize", capture, { passive: true });

    return () => {
      for (const mq of media) {
        mq.removeEventListener("change", onChange);
      }
      root?.removeEventListener("scroll", capture);
      window.removeEventListener("resize", capture);
    };
  }, [enabled, itemSelector, scrollSelector]);
}
