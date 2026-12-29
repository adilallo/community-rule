"use client";

import { useLayoutEffect, useState } from "react";
import { useAfterMotion } from "../../../hooks/useAfterMotion";

/**
 * Keeps what the page shows as it was when a dialog opened over it, until a
 * moment after the dialog is gone. What was picked in it then changes in view.
 *
 * @param value - What the page would show, such as a list with its picks.
 * @param isDialogOpen - True while the dialog is over it.
 * @returns What to show now. It is `value` itself once nothing is held back.
 *
 * @example
 * const shownOptions = useShownAfterDialog(options, openId !== null);
 */
export function useShownAfterDialog<T>(value: T, isDialogOpen: boolean): T {
  const [{ wasOpen, held }, setShown] = useState<{
    wasOpen: boolean;
    held: { value: T } | null;
  }>({ wasOpen: false, held: null });
  const afterMotion = useAfterMotion();

  // One state for both: React may apply the end of an earlier wait only after
  // this, and would then drop what is held while the dialog is open.
  if (isDialogOpen !== wasOpen) {
    setShown({ wasOpen: isDialogOpen, held: isDialogOpen ? { value } : held });
  }

  useLayoutEffect(() => {
    if (isDialogOpen) return undefined;
    return afterMotion("wait", () =>
      setShown((shown) => ({ ...shown, held: null })),
    );
  }, [isDialogOpen, afterMotion]);

  return held ? held.value : value;
}
