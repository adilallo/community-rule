"use client";

import { useEffect, useState } from "react";
import type { CreateFlowStep } from "../types";
import { rememberOpen, wasLeftOpen } from "../utils/stepPlace";

/**
 * Whether See all is open on a library. Next opens it closed. Back opens it as
 * it was left, because the place to go back to may only exist in the full list.
 *
 * @param step - The library's step.
 * @returns `[expanded, setExpanded]`, as from `useState`.
 *
 * @example
 * const [expanded, setExpanded] = useKeptSeeAll("membership-methods");
 */
export function useKeptSeeAll(step: CreateFlowStep) {
  const [expanded, setExpanded] = useState(() => wasLeftOpen(step));
  useEffect(() => rememberOpen(step, expanded), [step, expanded]);
  return [expanded, setExpanded] as const;
}
