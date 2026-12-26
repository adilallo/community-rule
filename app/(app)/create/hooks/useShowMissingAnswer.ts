"use client";

import { useLayoutEffect, useRef } from "react";
import { playMotion, scrollToPlace } from "../../../../lib/motion";
import { useCreateFlowContinueAttempt } from "../context/CreateFlowContinueAttemptContext";

const CONTROL = "button, input, textarea, [tabindex]";
const RED_WORDS = '[role="alert"], [data-missing-answer]';

/** The page and the step each scroll on some screens, so both cut it off. */
function isInView(question: HTMLElement): boolean {
  const { top, bottom: answersEnd } = question.getBoundingClientRect();
  // Under the last question the red words stand outside its box.
  const wordsEnd = question
    .querySelector(RED_WORDS)
    ?.getBoundingClientRect().bottom;
  const bottom = Math.max(answersEnd, wordsEnd ?? answersEnd);
  const step = question.closest("main")?.getBoundingClientRect();
  return (
    top >= Math.max(0, step?.top ?? 0) &&
    bottom <= Math.min(window.innerHeight, step?.bottom ?? Infinity)
  );
}

/**
 * After a press on the main button with a required question left open: moves to
 * that question, unless it can be read already, and fades in its red words once
 * it stands still. Focus goes to the first answer of the question.
 *
 * @param missingIds - Element ids of the open questions, top to bottom. Each
 * element holds its question, answers and red words.
 *
 * @example
 * useShowMissingAnswer(showSizeError ? [SIZE_ID] : []);
 */
export function useShowMissingAnswer(missingIds: readonly string[]): void {
  const { attempts } = useCreateFlowContinueAttempt();
  const seenAttemptsRef = useRef(attempts);
  const ids = missingIds.join(" ");

  useLayoutEffect(() => {
    const isNewPress = attempts > seenAttemptsRef.current;
    seenAttemptsRef.current = attempts;
    if (!isNewPress || !ids) return;

    const questions = ids
      .split(" ")
      .map((id) => document.getElementById(id))
      .filter((question) => question !== null);
    const [first] = questions;
    if (!first) return;
    first
      .querySelector<HTMLElement>(CONTROL)
      ?.focus({ preventScroll: true });

    const moves = !isInView(first);
    if (moves) scrollToPlace(first);
    for (const question of questions) {
      const words = question.querySelector(RED_WORDS);
      // Words that were there before this press stay.
      if (words?.matches(".motion-fade, .motion-fade-after-move")) continue;
      playMotion(words, moves ? "motion-fade-after-move" : "motion-fade");
    }
  }, [attempts, ids]);
}
