"use client";

import { useEffect, useRef } from "react";

const DIALOG_HISTORY_STATE = { createFlowDialog: true } as const;

let nextLayerId = 0;
const openLayers: number[] = [];
/** True while a nested dialog drops its own history entry without user Back. */
let ignoreProgrammaticPop = false;
/** True from a closing dialog's `history.back()` until the browser has done it. */
let isDroppingEntry = false;

const DROP_ENTRY_TIMEOUT_MS = 1000;

/**
 * Wait for this before leaving the page from a dialog's button. The dialog
 * drops its history entry with `history.back()`, and the router cancels a
 * `push` that has not finished when that arrives, so the person stays put.
 */
export async function dialogHistoryDropped(): Promise<void> {
  const deadline = Date.now() + DROP_ENTRY_TIMEOUT_MS;
  while (
    (openLayers.length > 0 || isDroppingEntry) &&
    Date.now() < deadline
  ) {
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}

/**
 * Browser Back with a create-flow dialog open closes the dialog and stays
 * on the step. Nested wizards close first. Close / Escape still ask to
 * discard unsaved work; Back uses the same `onClose` so a declined discard
 * re-pushes history.
 *
 * `onClose` is read from a ref so typing (a new callback each render) does
 * not re-run this effect. Cleanup only drops the history entry when the
 * dialog actually closes, not when the callback identity changes.
 */
export function useCreateFlowDialogHistory(
  isOpen: boolean,
  onClose: () => void | Promise<void>,
): void {
  const isOpenRef = useRef(isOpen);
  isOpenRef.current = isOpen;
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return;

    const layerId = nextLayerId++;
    let ownsHistory = true;
    openLayers.push(layerId);
    window.history.pushState(DIALOG_HISTORY_STATE, "");

    const onPop = () => {
      if (ignoreProgrammaticPop) return;
      if (openLayers[openLayers.length - 1] !== layerId) return;
      ownsHistory = false;
      openLayers.pop();
      void Promise.resolve(onCloseRef.current()).then(() => {
        requestAnimationFrame(() => {
          if (!isOpenRef.current) return;
          ownsHistory = true;
          openLayers.push(layerId);
          window.history.pushState(DIALOG_HISTORY_STATE, "");
        });
      });
    };

    window.addEventListener("popstate", onPop);
    return () => {
      window.removeEventListener("popstate", onPop);
      const idx = openLayers.lastIndexOf(layerId);
      if (idx >= 0) openLayers.splice(idx, 1);
      if (ownsHistory && window.history.state?.createFlowDialog) {
        ignoreProgrammaticPop = true;
        isDroppingEntry = true;
        window.addEventListener(
          "popstate",
          () => {
            isDroppingEntry = false;
          },
          { once: true },
        );
        window.history.back();
        requestAnimationFrame(() => {
          ignoreProgrammaticPop = false;
        });
      }
    };
  }, [isOpen]);
}
