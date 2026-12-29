"use client";

import { useLayoutEffect, type RefObject } from "react";

const HEIGHT = "--dialog-height";

/** Raises the height the dialog holds to `height`. It never lowers it. */
export function holdHeight(dialog: HTMLElement, height: number): void {
  const held = parseFloat(dialog.style.getPropertyValue(HEIGHT)) || 0;
  if (height > held) dialog.style.setProperty(HEIGHT, `${height}px`);
}

/**
 * An open dialog never gets shorter, so its buttons stay under the pointer
 * when the words above them change. A new window size starts it over.
 */
export function useHeldHeight(
  isOpen: boolean,
  dialogRef: RefObject<HTMLDivElement | null>,
): void {
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!isOpen || !dialog || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() =>
      holdHeight(dialog, dialog.offsetHeight),
    );
    observer.observe(dialog);
    const startOver = () => dialog.style.removeProperty(HEIGHT);
    window.addEventListener("resize", startOver);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", startOver);
    };
  }, [dialogRef, isOpen]);
}
