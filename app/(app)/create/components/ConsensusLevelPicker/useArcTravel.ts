"use client";

import { useEffect, useRef, useState } from "react";
import {
  MOTION_MS,
  easeArrive,
  prefersReducedMotion,
} from "../../../../../lib/motion";

/**
 * Moves the handle along the arc to `position`. Only `travelTo` starts a
 * move. Without it the handle is at `position` at once, so a drag never lags.
 */
export function useArcTravel(position: number) {
  /** How much of the way is still to go, as a part of the arc. */
  const [left, setLeft] = useState(0);
  const frameRef = useRef(0);

  useEffect(() => () => cancelAnimationFrame(frameRef.current), []);

  const stopTravel = () => {
    cancelAnimationFrame(frameRef.current);
    setLeft(0);
  };

  const travelTo = (to: number) => {
    const way = position + left - to;
    stopTravel();
    if (way === 0 || prefersReducedMotion()) return;
    setLeft(way);
    let start: number | undefined;
    const step = (now: number) => {
      start ??= now;
      const progress = Math.min(1, (now - start) / MOTION_MS.arrive);
      setLeft(way * (1 - easeArrive(progress)));
      if (progress < 1) frameRef.current = requestAnimationFrame(step);
    };
    frameRef.current = requestAnimationFrame(step);
  };

  return { shownPosition: position + left, travelTo, stopTravel };
}
