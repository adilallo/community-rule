"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef } from "react";
import { createFlowStateHasProgress } from "../../../../lib/create/draftHydrationUtils";
import { useCommunityLogoUpload } from "../context/CommunityLogoUploadContext";
import { useCreateFlow } from "../context/CreateFlowContext";
import type { CreateFlowStep } from "../types";
import {
  endCommunityCardVisit,
  forgetCommunityCardVisit,
  isCommunityCardStep,
  readCommunityCardVisit,
  startCommunityCardVisit,
  withAnswersFromBefore,
  type CommunityCardStep,
} from "../utils/communityCardVisit";
import { CREATE_ROUTES } from "../utils/createFlowPaths";
import type { CreateFlowReviewReturnTarget } from "../utils/flowSteps";

/**
 * A step opened from the community card goes back to the card, with the new
 * answers or with the ones from before.
 *
 * @returns `returnToCard` while such a step is open, otherwise `null`.
 */
export function useCommunityCardStep(
  currentStep: CreateFlowStep | null,
  reviewReturnTarget: CreateFlowReviewReturnTarget | null,
): ((_options: { keep: boolean }) => void) | null {
  const router = useRouter();
  const { state, replaceState, draftRead } = useCreateFlow();
  const { cancelFromVisit } = useCommunityLogoUpload();
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  });

  const cardStep =
    reviewReturnTarget === "review" && isCommunityCardStep(currentStep)
      ? currentStep
      : null;

  const leave = useCallback(
    (step: CommunityCardStep, keep: boolean) => {
      const visit = readCommunityCardVisit();
      if (!keep && visit?.step === step) {
        cancelFromVisit(visit);
        replaceState((prev) => withAnswersFromBefore(prev, visit));
      }
      endCommunityCardVisit(step);
    },
    [cancelFromVisit, replaceState],
  );

  const openStepRef = useRef<CommunityCardStep | null>(null);
  useEffect(() => {
    const closed = openStepRef.current;
    openStepRef.current = cardStep;
    // The browser's Back. A popstate listener is no use here: Next may have
    // drawn the card, and taken the listener away, before it is called.
    // Leaving for anywhere else, as to save, keeps the new answers.
    if (closed && currentStep === "review" && readCommunityCardVisit()) {
      leave(closed, false);
    }
    if (!cardStep) {
      forgetCommunityCardVisit();
      return;
    }
    // Reached with the browser's own buttons: the card did not start a visit.
    // An empty draft may still be filled from the account, and is not "before".
    if (
      draftRead &&
      createFlowStateHasProgress(stateRef.current) &&
      readCommunityCardVisit()?.step !== cardStep
    ) {
      startCommunityCardVisit(cardStep, stateRef.current);
    }
  }, [cardStep, currentStep, draftRead, leave]);

  const returnToCard = useCallback(
    ({ keep }: { keep: boolean }) => {
      if (!cardStep) return;
      // A field stores its tidied text as it loses focus, so that comes first.
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      leave(cardStep, keep);
      router.push(CREATE_ROUTES.review);
    },
    [cardStep, leave, router],
  );

  return cardStep ? returnToCard : null;
}
