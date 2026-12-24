import { useEffect, useRef, useState } from "react";

/**
 * Visible viewport box, including the shrink and offset when a phone keyboard opens.
 *
 * iOS Safari reports the keyboard by shrinking `visualViewport.height` and
 * shifting `offsetTop`. A `fixed` overlay has to use both, or its footer stays
 * in the layout viewport behind the keyboard.
 *
 * The overlay shrinks after the browser has already scrolled to the focused
 * field, which can leave a low field hidden behind the footer until the reader
 * types. When the height drops, the field is scrolled back into view.
 *
 * @param enabled When false, skip listeners and return `undefined`.
 * @returns Height and top offset of `visualViewport`, or `undefined` when disabled.
 *
 * @example
 * const viewport = useVisualViewportHeight(isOpen);
 */
export function useVisualViewportHeight(
  enabled: boolean,
): { height: number; offsetTop: number } | undefined {
  const [frame, setFrame] = useState<
    { height: number; offsetTop: number } | undefined
  >(undefined);
  const previousHeight = useRef<number | undefined>(undefined);
  const height = enabled ? frame?.height : undefined;

  useEffect(() => {
    const shrank =
      height !== undefined &&
      previousHeight.current !== undefined &&
      height < previousHeight.current;
    previousHeight.current = height;
    if (!shrank) return;
    // Two frames: the reduced motion rule in tailwind.css gives the overlay's
    // height a 0.01ms transition, so it still measures the old size in the first.
    let frameId = requestAnimationFrame(() => {
      frameId = requestAnimationFrame(() => {
        const field = document.activeElement;
        if (field?.matches("input, textarea, select")) {
          field.scrollIntoView({ block: "nearest" });
        }
      });
    });
    return () => cancelAnimationFrame(frameId);
  }, [height]);

  useEffect(() => {
    if (!enabled) return;
    const vp = window.visualViewport;
    const sync = () => {
      const visibleHeight = vp?.height ?? window.innerHeight;
      const scale = vp?.scale ?? 1;
      // Pinch zoom shrinks the visual viewport as well. Only a keyboard should
      // resize the dialog, or zooming in would squeeze it out of reach.
      const next =
        scale > 1
          ? { height: Math.round(visibleHeight * scale), offsetTop: 0 }
          : { height: visibleHeight, offsetTop: vp?.offsetTop ?? 0 };
      setFrame((prev) =>
        prev && prev.height === next.height && prev.offsetTop === next.offsetTop
          ? prev
          : next,
      );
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

  return enabled ? frame : undefined;
}
