"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import {
  CREATE_FLOW_NOTICES_HEIGHT,
  CREATE_FLOW_NOTICES_ID,
} from "../components/createFlowLayoutTokens";

/**
 * How much lower than its own place under the title an element starts when it
 * sits in the middle between the title and the wizard's footer. The space it
 * has under the title without this is the least it ever gets. Also tells the
 * step how much of it a message above the footer covers, for a title that is
 * centered on its own.
 *
 * @returns A ref for the element, and the distance to give it as a top margin:
 * `null` when it does not fit or stands beside the title, `undefined` until it
 * is measured.
 *
 * @example
 * const [cardsRef, lower] = useCenterInCreateFlowMain<HTMLDivElement>();
 */
export function useCenterInCreateFlowMain<T extends HTMLElement>(): [
  RefObject<T | null>,
  number | null | undefined,
] {
  const ref = useRef<T>(null);
  const [lower, setLower] = useState<number | null>();

  const measure = useCallback(() => {
    const element = ref.current;
    const main = element?.closest<HTMLElement>("[data-create-flow-main]");
    const title = main?.querySelector("h1");
    if (!element || !main || !title) return;
    const box = element.getBoundingClientRect();
    const start =
      box.top - (parseFloat(getComputedStyle(element).marginTop) || 0);
    const spaceAbove = start - title.getBoundingClientRect().bottom;
    // A message above the footer takes its height from the step. Counted in,
    // it covers the end of the step and moves nothing.
    const notices =
      document.getElementById(CREATE_FLOW_NOTICES_ID)?.offsetHeight ?? 0;
    // Set here and not through a render, which would come a frame late.
    main.style.setProperty(CREATE_FLOW_NOTICES_HEIGHT, `${notices}px`);
    const room = main.clientHeight + notices;
    const startInMain =
      start - main.getBoundingClientRect().top + main.scrollTop;
    const spaceBelow = room - startInMain - box.height;
    // In a window too short to pin the footer the step is as tall as what is
    // in it, so everything would seem to fit.
    const isPinned = main.clientHeight < window.innerHeight;
    setLower(
      isPinned && spaceAbove >= 0 && spaceBelow >= 0
        ? Math.max(0, (spaceBelow - spaceAbove) / 2)
        : null,
    );
  }, []);

  // After every render, so a deck that grows or shrinks is never painted in
  // its old place.
  useLayoutEffect(measure);

  useEffect(() => {
    const element = ref.current;
    const main = element?.closest<HTMLElement>("[data-create-flow-main]");
    const title = main?.querySelector("h1");
    if (!element || !main || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    observer.observe(main);
    if (title) observer.observe(title);
    return () => observer.disconnect();
  }, [measure]);

  return [ref, lower];
}
