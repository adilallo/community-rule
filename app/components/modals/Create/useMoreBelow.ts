"use client";

import { useEffect, useState, type RefCallback } from "react";

/** Under this, a title as tall as at twice its size leaves too little to read in. */
const LEAST_ROOM_PX = 96;

const NOTHING_BELOW = { hasMore: false, scrolls: false };

/**
 * Whether the end of a scrolling area is out of view, so there is more to
 * scroll to, and whether the area scrolls at all. The marker at `endRef` sits
 * in the content, one level inside the scrolling element.
 *
 * `titleScrolls` is for a title so tall that it would push the content onto
 * the buttons: the body then scrolls as a whole.
 */
export function useMoreBelow(): {
  endRef: RefCallback<HTMLDivElement>;
  hasMore: boolean;
  scrolls: boolean;
  titleScrolls: boolean;
} {
  const [end, endRef] = useState<HTMLDivElement | null>(null);
  const [below, setBelow] = useState(NOTHING_BELOW);
  const [titleScrolls, setTitleScrolls] = useState(false);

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

  useEffect(() => {
    const content = end?.parentElement;
    const title = content?.parentElement?.previousElementSibling;
    const body = content?.closest<HTMLElement>("[data-dialog-body]");
    if (!content || !title || !body || typeof ResizeObserver === "undefined")
      return;
    const observer = new ResizeObserver(() => {
      const room = body.clientHeight - title.getBoundingClientRect().height;
      setTitleScrolls(room < LEAST_ROOM_PX && content.offsetHeight > room);
    });
    for (const element of [body, title, content]) observer.observe(element);
    return () => {
      observer.disconnect();
      setTitleScrolls(false);
    };
  }, [end]);

  // The place a dialog goes back to is set before the body scrolls.
  useEffect(() => {
    const focused = document.activeElement;
    if (titleScrolls && end?.parentElement?.contains(focused))
      focused?.scrollIntoView?.({ block: "nearest" });
  }, [end, titleScrolls]);

  return {
    endRef,
    hasMore: below.hasMore,
    scrolls: below.scrolls || titleScrolls,
    titleScrolls,
  };
}
