import type {
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent,
} from "react";

/**
 * Close a dialog scrim only when the press both started and ended on the
 * scrim (WCAG 2.5.2). Press-scrim/release-inside and press-inside/release-scrim
 * leave the dialog open, though the browser sends the scrim a click for both.
 *
 * So does a tap while `isJustOpened`: it is the second tap on the button that
 * opened the dialog. WebKit reports it with a `detail` of 1, so only the time
 * tells. For a mouse `detail` is right.
 */
export function createOverlayPointerClose(
  onClose: () => void,
  isJustOpened: () => boolean,
) {
  let startedOnScrim = false;
  let endedOnScrim = false;

  return {
    onPointerDown: (event: ReactPointerEvent<HTMLElement>) => {
      const isSecondTap =
        ["touch", "pen"].includes(event.pointerType) && isJustOpened();
      startedOnScrim = event.target === event.currentTarget && !isSecondTap;
      endedOnScrim = false;
    },
    onPointerUp: (event: ReactPointerEvent<HTMLElement>) => {
      endedOnScrim = startedOnScrim && event.target === event.currentTarget;
      startedOnScrim = false;
    },
    onPointerCancel: () => {
      startedOnScrim = false;
      endedOnScrim = false;
    },
    onClick: (event: ReactMouseEvent<HTMLElement>) => {
      // The second click of a double click on the button that opened the dialog
      // lands on the scrim.
      if (endedOnScrim && event.detail < 2) onClose();
      endedOnScrim = false;
    },
  };
}
