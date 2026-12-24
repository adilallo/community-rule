"use client";

import { useEffect, useState, type RefObject } from "react";

/**
 * Whether the end of a scrolling area is out of view, so there is more to
 * scroll to.
 */
export function useMoreBelow(endRef: RefObject<HTMLElement | null>): boolean {
  const [hasMore, setHasMore] = useState(false);

  useEffect(() => {
    const end = endRef.current;
    if (!end || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver((entries) => {
      setHasMore(!entries[entries.length - 1].isIntersecting);
    });
    observer.observe(end);
    return () => observer.disconnect();
  }, [endRef]);

  return hasMore;
}
