"use client";

import { useCallback } from "react";
import { useMessages } from "../contexts/MessagesContext";
import { useAsyncConfirm, type AsyncConfirmOptions } from "./useAsyncConfirm";

/**
 * Asks "Discard unsaved changes?" before a dialog closes on typed words, and
 * closes at once when nothing changed.
 *
 * @param changed - True once the dialog holds something that closing would lose.
 * @param onClose - Runs when nothing changed, or when the person picks Discard.
 * @param words - Replaces some or all of the shared question's words.
 * @returns `requestClose` for the dialog's `onClose` and `onCancel`, and
 * `confirmDialog` to render once, after the dialog.
 *
 * @example
 * const { requestClose, confirmDialog } = useAskBeforeClosing(changed, onClose);
 * return (
 *   <>
 *     <Create changed={changed} onClose={requestClose} onCancel={requestClose} />
 *     {confirmDialog}
 *   </>
 * );
 */
export function useAskBeforeClosing(
  changed: boolean,
  onClose: () => void,
  words?: Partial<AsyncConfirmOptions>,
) {
  const copy = useMessages().create.customRule.modalKebabMenu;
  const { requestConfirm, confirmDialog } = useAsyncConfirm();
  const { title, description, proceedText, cancelText, ariaLabel, keepFirst } =
    words ?? {};

  const requestClose = useCallback(async () => {
    if (changed) {
      const discard = await requestConfirm({
        title: title ?? copy.discardUnsavedCustomizeChangesTitle,
        description:
          description ?? copy.discardUnsavedCustomizeChangesDescription,
        proceedText: proceedText ?? copy.discardUnsavedCustomizeChangesProceed,
        cancelText: cancelText ?? copy.discardUnsavedCustomizeChangesCancel,
        ariaLabel,
        keepFirst,
      });
      if (!discard) return;
    }
    onClose();
  }, [
    ariaLabel,
    cancelText,
    changed,
    copy,
    description,
    keepFirst,
    onClose,
    proceedText,
    requestConfirm,
    title,
  ]);

  return { requestClose, confirmDialog };
}
