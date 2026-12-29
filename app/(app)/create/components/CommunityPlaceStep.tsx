"use client";

import { searchPlaces } from "../../../../lib/create/searchPlaces";
import { useCommunityPlaceAnswer } from "../context/CommunityPlaceAnswerContext";
import { CommunityPlaceScreen } from "../screens/text/CommunityPlaceScreen";

/** The place question with the layout's answer and the real search. */
export function CommunityPlaceStep() {
  return (
    <CommunityPlaceScreen
      {...useCommunityPlaceAnswer()}
      searchPlaces={searchPlaces}
    />
  );
}
