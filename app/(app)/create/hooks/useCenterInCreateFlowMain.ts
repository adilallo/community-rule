"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import { CREATE_FLOW_NOTICES_ID } from "../components/createFlowLayoutTokens";

/**
 * How far below the wizard's top bar an element starts when it sits in the
 * middle between that bar and the footer.
 *
 * @returns A ref for the element, without padding or margins of its own, and
 * the distance: `null` when the element does not fit, `undefined` until it is
 * measured.
 *
 * @example
 * const [groupRef, top] = useCenterInCreateFlowMain<HTMLDivElement>();
 */
export function useCenterInCreateFlowMain<T extends HTMLElement>(): [
  RefObject<T | null>,
  number | null | undefined,
] {
  const ref = useRef<T>(null);
  const [top, setTop] = useState<number | null>();

  const measure = useCallback(() => {
    const element = ref.current;
    const main = element?.closest("[data-create-flow-main]");
    if (!element || !main) return;
    // A message above the footer takes its height from the step. Counted in,
    // it covers the end of the step and moves nothing.
    const notices = document.getElementById(CREATE_FLOW_NOTICES_ID);
    const room = main.clientHeight + (notices?.offsetHeight ?? 0);
    const free = room - element.offsetHeight;
    // In a window too short to pin the footer the step is as tall as what is
    // in it, so everything would seem to fit.
    const isPinned = main.clientHeight < window.innerHeight;
    setTop(isPinned && free >= 0 ? free / 2 : null);
  }, []);

  // After every render, so a deck that grows or shrinks is never painted in
  // its old place.
  useLayoutEffect(measure);

  useEffect(() => {
    const main = ref.current?.closest("[data-create-flow-main]");
    if (!ref.current || !main || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(ref.current);
    observer.observe(main);
    return () => observer.disconnect();
  }, [measure]);

  return [ref, top];
}
