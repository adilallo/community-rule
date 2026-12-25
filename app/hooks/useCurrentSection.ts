import { useEffect, useState, type RefObject } from "react";
import {
  findSectionHeading,
  SECTION_LANDING_OFFSET,
} from "../../lib/sectionHeading";

/**
 * The section a person is reading, for a bar that sticks above the sections.
 * Works in any scroll area, because it only compares places on screen.
 *
 * @param barRef - The sticky box, placed just before the first section
 * @param sections - The page's sections, in order
 * @returns The section's id, or null until the first heading passes the bar
 */
export function useCurrentSection(
  barRef: RefObject<HTMLElement>,
  sections: readonly { id: string }[],
): string | null {
  const [currentId, setCurrentId] = useState<string | null>(null);

  useEffect(() => {
    let frame = 0;
    /** A short last section cannot reach the bar, so a jump to it is kept. */
    let landed: { id: string; top: number } | null = null;

    const headings = () =>
      sections.flatMap(({ id }) => {
        const element = findSectionHeading(id);
        return element ? [{ id, element }] : [];
      });

    const update = () => {
      frame = 0;
      const bar = barRef.current;
      const all = headings();
      if (!bar || all.length === 0) return;
      const topOf = (element: HTMLElement) =>
        element.getBoundingClientRect().top;
      const barTop = bar.getBoundingClientRect().top;

      if (topOf(all[0].element) >= barTop) {
        landed = null;
        if (bar.contains(document.activeElement)) {
          const { element } = all[0];
          if (!element.hasAttribute("tabindex")) element.tabIndex = -1;
          element.focus({ preventScroll: true });
        }
        setCurrentId(null);
        return;
      }

      const landedElement = all.find(({ id }) => id === landed?.id)?.element;
      if (
        landed &&
        landedElement &&
        Math.abs(topOf(landedElement) - landed.top) < 2
      ) {
        setCurrentId(landed.id);
        return;
      }
      landed = null;
      const line = barTop + SECTION_LANDING_OFFSET + 1;
      const passed = all.filter(({ element }) => topOf(element) <= line);
      setCurrentId((passed.at(-1) ?? all[0]).id);
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const handleFocus = (event: FocusEvent) => {
      const heading = headings().find(
        ({ element }) => element === event.target,
      );
      if (!heading) return;
      landed = {
        id: heading.id,
        top: heading.element.getBoundingClientRect().top,
      };
      schedule();
    };

    schedule();
    document.addEventListener("scroll", schedule, {
      capture: true,
      passive: true,
    });
    window.addEventListener("resize", schedule);
    document.addEventListener("focusin", handleFocus);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("scroll", schedule, { capture: true });
      window.removeEventListener("resize", schedule);
      document.removeEventListener("focusin", handleFocus);
    };
  }, [barRef, sections]);

  return currentId;
}
