"use client";

import { useCallback, useState } from "react";

/**
 * Whether an element is short enough to show whole between the wizard's top bar
 * and footer.
 *
 * @param space What has to stay free above and below it together, in pixels.
 * @returns A ref for the element, and the answer.
 *
 * @example
 * const [rowRef, fits] = useFitsCreateFlowMain(32);
 */
export function useFitsCreateFlowMain(space = 0): [
  (_element: HTMLElement | null) => (() => void) | undefined,
  boolean,
] {
  const [fits, setFits] = useState(true);
  const ref = useCallback((element: HTMLElement | null) => {
    const main = element?.closest("[data-create-flow-main]");
    if (!element || !main) return undefined;
    const measure = () =>
      setFits(element.offsetHeight + space <= main.clientHeight);
    measure();
    if (typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    observer.observe(main);
    return () => observer.disconnect();
  }, [space]);
  return [ref, fits];
}
