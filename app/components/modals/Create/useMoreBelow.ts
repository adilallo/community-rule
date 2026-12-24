"use client";

import { useEffect, useState, type RefCallback } from "react";

const NOTHING_BELOW = { hasMore: false, scrolls: false };

/**
 * Whether the end of a scrolling area is out of view, so there is more to
 * scroll to, and whether the area scrolls at all. The marker at `endRef` sits
 * in the content, one level inside the scrolling element.
 */
export function useMoreBelow(): {
  endRef: RefCallback<HTMLDivElement>;
  hasMore: boolean;
  scrolls: boolean;
} {
  const [end, endRef] = useState<HTMLDivElement | null>(null);
  const [below, setBelow] = useState(NOTHING_BELOW);

  useEffect(() => {
    const area = end?.parentElement?.parentElement;
    if (!end || !area || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver((entries) => {
      setBelow({
        hasMore: !entries[entries.length - 1].isIntersecting,
        scrolls: area.scrollHeight > area.clientHeight,
      });
    });
    observer.observe(end);
    return () => {
      observer.disconnect();
      setBelow(NOTHING_BELOW);
    };
  }, [end]);

  return { endRef, ...below };
}
