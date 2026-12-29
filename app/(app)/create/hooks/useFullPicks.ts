"use client";

import { useCallback, useEffect, useState } from "react";
import { useAfterMotion } from "../../../hooks/useAfterMotion";
import { announce } from "../../../../lib/announce";
import { MOTION_MS, prefersReducedMotion } from "../../../../lib/motion";

/** A reading time, so reduced motion keeps it. */
const COUNT_STAYS_BRIGHT_MS = 1000;

/**
 * What a list shows once nothing more can be picked: the rest dims a moment
 * after the last pick, and a press on one of them lights up the count.
 */
export function useFullPicks(
  isFull: boolean,
  sentence: string,
): {
  isRestDim: boolean;
  isCountBright: boolean;
  onPressWhenFull: () => void;
} {
  const afterMotion = useAfterMotion();
  const [hasWaited, setHasWaited] = useState(isFull);
  const [press, setPress] = useState(0);

  useEffect(() => {
    if (!isFull) return;
    const cancel = afterMotion("wait", () => setHasWaited(true));
    return () => {
      cancel();
      setHasWaited(false);
      setPress(0);
    };
  }, [afterMotion, isFull]);

  useEffect(() => {
    if (press === 0) return;
    const timer = window.setTimeout(
      () => setPress(0),
      COUNT_STAYS_BRIGHT_MS + (prefersReducedMotion() ? 0 : MOTION_MS.change),
    );
    return () => window.clearTimeout(timer);
  }, [press]);

  const onPressWhenFull = useCallback(() => {
    setPress((last) => last + 1);
    announce(sentence);
  }, [sentence]);

  return {
    isRestDim: isFull && hasWaited,
    isCountBright: isFull && press > 0,
    onPressWhenFull,
  };
}
