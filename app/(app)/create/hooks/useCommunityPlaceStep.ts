"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useCreateFlow } from "../context/CreateFlowContext";
import {
  placeAnswerFrom,
  placeButton,
  savedPlaceAfter,
  type PlaceAnswer,
  type SavedPlace,
} from "../utils/placeAnswer";

/**
 * The place question's answer. A pick goes into the draft at once, so leaving
 * any way keeps it. Words that are neither picked nor kept never go there by
 * themselves: they are held here until the main button decides.
 *
 * @param isOpen - Whether the place step is on the page.
 * @param fromCard - Opened from the community card, which saves words as written.
 * @returns The answer, its setter, and what the main button says and does.
 *
 * @example
 * const { answer, changeAnswer, button, confirmPlace } =
 *   useCommunityPlaceStep(isOpen, fromCard);
 */
export function useCommunityPlaceStep(isOpen: boolean, fromCard: boolean) {
  const { state, updateState } = useCreateFlow();
  const { communityLocation, communityPlace } = state;
  const saved = useMemo<SavedPlace>(
    () => ({ communityLocation, communityPlace }),
    [communityLocation, communityPlace],
  );
  /** `null` until something changes, so a draft that arrives late still shows. */
  const [changed, setChanged] = useState<PlaceAnswer | null>(null);
  /** What a pick replaced. Typing on takes the pick back out. */
  const beforePickRef = useRef<SavedPlace | null>(null);
  /**
   * The place that was saved when the main button was pressed. The draft changes before the next
   * step is there, and the button would say Skip in between.
   */
  const [confirmedOver, setConfirmedOver] = useState<SavedPlace | null>(null);

  useEffect(() => {
    if (isOpen) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the layout outlives the step
    setChanged(null);
    setConfirmedOver(null);
    beforePickRef.current = null;
  }, [isOpen]);

  const changeAnswer = useCallback(
    (next: PlaceAnswer) => {
      setChanged(next);
      setConfirmedOver(null);
      const before = beforePickRef.current;
      if (next.picked) {
        beforePickRef.current ??= saved;
        updateState(savedPlaceAfter(next, saved, false), { typed: true });
      } else if (before) {
        beforePickRef.current = null;
        updateState(before, { typed: true });
      }
    },
    [saved, updateState],
  );

  const confirmPlace = useCallback(() => {
    if (!changed) return;
    setConfirmedOver((earlier) => earlier ?? saved);
    updateState(savedPlaceAfter(changed, saved, fromCard), { typed: true });
  }, [changed, fromCard, saved, updateState]);

  const answer = changed ?? placeAnswerFrom(saved);
  return {
    answer,
    changeAnswer,
    button: placeButton(answer, confirmedOver ?? saved, fromCard),
    confirmPlace,
  };
}
