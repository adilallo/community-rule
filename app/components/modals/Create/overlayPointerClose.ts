import type { PointerEvent as ReactPointerEvent } from "react";

/**
 * Close a dialog scrim on pointerup only when the press also started on the
 * scrim (WCAG 2.5.2). Press-scrim/release-inside and press-inside/release-scrim
 * leave the dialog open.
 */
export function createOverlayPointerClose(onClose: () => void) {
  let startedOnScrim = false;

  return {
    onPointerDown: (event: ReactPointerEvent<HTMLElement>) => {
      startedOnScrim = event.target === event.currentTarget;
    },
    onPointerUp: (event: ReactPointerEvent<HTMLElement>) => {
      const shouldClose =
        startedOnScrim && event.target === event.currentTarget;
      startedOnScrim = false;
      if (shouldClose) onClose();
    },
    onPointerCancel: () => {
      startedOnScrim = false;
    },
  };
}
