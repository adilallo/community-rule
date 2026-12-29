"use client";

import { useMemo, useRef, type RefObject } from "react";

export type ListPlace = {
  /** Call with the pressed row's id before its section opens over the list. */
  keep: (_rowId: string) => void;
  /** Call in a layout effect once the section shows. */
  startAtTop: () => void;
  /** Call in a layout effect once the list shows again. */
  goBackTo: (_row: HTMLElement | null) => void;
};

/**
 * The list and an open section share one scrolling box, so without this a
 * section would start halfway down and the list would come back at another
 * place. Which box scrolls depends on the height of the window.
 *
 * @param bodyRef - An element inside that box, there in the list and in a section.
 */
export function useListPlace(
  bodyRef: RefObject<HTMLElement | null>,
): ListPlace {
  const keptRef = useRef<{ rowId: string; tops: number[] }>({
    rowId: "",
    tops: [],
  });

  return useMemo(() => {
    const boxes = () => {
      const found: HTMLElement[] = [];
      let box = bodyRef.current?.parentElement;
      while (box && box !== document.body) {
        found.push(box);
        box = box.parentElement;
      }
      return found;
    };
    return {
      keep: (rowId) => {
        keptRef.current = {
          rowId,
          tops: boxes().map((box) => box.scrollTop),
        };
      },
      startAtTop: () => {
        for (const box of boxes()) box.scrollTop = 0;
      },
      goBackTo: (row) => {
        const { rowId, tops } = keptRef.current;
        // Not by element: a dialog can draw a new box for each section.
        for (const [index, box] of boxes().entries()) {
          box.scrollTop = tops[index] ?? 0;
        }
        row?.focus({ preventScroll: true });
        // After Next section, or for a new section, the row can be out of view.
        if (row?.id !== rowId) row?.scrollIntoView?.({ block: "nearest" });
      },
    };
  }, [bodyRef]);
}
