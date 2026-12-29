import type { PointerEvent as ReactPointerEvent } from "react";

/**
 * Close a dialog scrim on pointerup only when the press also started on the
 * scrim (WCAG 2.5.2). Press-scrim/release-inside and press-inside/release-scrim
 * leave the dialog open, and so does a tap while `isJustOpened`: it is the
 * second tap on the button that opened the dialog. WebKit reports it with a
 * `detail` of 1, so only the time tells. For a mouse `detail` is right.
 */
export function createOverlayPointerClose(
  onClose: () => void,
  isJustOpened: () => boolean,
) {
  let startedOnScrim = false;

  return {
    onPointerDown: (event: ReactPointerEvent<HTMLElement>) => {
      const isSecondTap =
        ["touch", "pen"].includes(event.pointerType) && isJustOpened();
      startedOnScrim = event.target === event.currentTarget && !isSecondTap;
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
