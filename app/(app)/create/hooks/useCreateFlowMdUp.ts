"use client";

import { useSyncExternalStore } from "react";

/** `--breakpoint-md` (640px). */
const CREATE_FLOW_MIN_WIDTH_MD = "(min-width: 640px)";

const isMdUp = () => window.matchMedia(CREATE_FLOW_MIN_WIDTH_MD).matches;

function subscribe(onChange: () => void) {
  const media = window.matchMedia(CREATE_FLOW_MIN_WIDTH_MD);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

/**
 * True at viewport ≥640px (pairs with Tailwind `md:` on create-flow screens).
 * The server and the first load say true. A step opened later is right from its
 * first frame: with the large title for one frame, Back on a phone would put
 * the page in the wrong place.
 */
export function useCreateFlowMdUp(): boolean {
  return useSyncExternalStore(subscribe, isMdUp, () => true);
}
