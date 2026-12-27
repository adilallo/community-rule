"use client";

import { createContext, useContext } from "react";
import type { PlaceAnswer } from "../utils/placeAnswer";

type CommunityPlaceAnswerContextValue = {
  answer: PlaceAnswer;
  onAnswerChange: (_answer: PlaceAnswer) => void;
  /** Opened from the community card, where the main button says Confirm. */
  fromCard: boolean;
};

/** The place question: the layout's main button has to know what is picked. */
const CommunityPlaceAnswerContext =
  createContext<CommunityPlaceAnswerContextValue>({
    answer: { words: "", picked: null },
    onAnswerChange: () => {},
    fromCard: false,
  });

export const CommunityPlaceAnswerProvider =
  CommunityPlaceAnswerContext.Provider;

export function useCommunityPlaceAnswer(): CommunityPlaceAnswerContextValue {
  return useContext(CommunityPlaceAnswerContext);
}
