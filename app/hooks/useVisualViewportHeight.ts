import { useEffect, useState } from "react";

/**
 * Visible viewport height, including the shrink when a phone keyboard opens.
 *
 * @param enabled When false, skip listeners and return `undefined`.
 * @returns Pixel height of `visualViewport`, or `undefined` when disabled.
 *
 * @example
 * const viewportHeight = useVisualViewportHeight(isOpen);
 */
export function useVisualViewportHeight(enabled: boolean): number | undefined {
  const [height, setHeight] = useState<number | undefined>(undefined);

  useEffect(() => {
    if (!enabled) return;
    const vp = window.visualViewport;
    const sync = () => {
      setHeight(vp?.height ?? window.innerHeight);
    };
    sync();
    vp?.addEventListener("resize", sync);
    vp?.addEventListener("scroll", sync);
    window.addEventListener("resize", sync);
    return () => {
      vp?.removeEventListener("resize", sync);
      vp?.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
    };
  }, [enabled]);

  return enabled ? height : undefined;
}
