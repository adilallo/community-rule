import {
  placeOf,
  type CommunityPlace,
} from "../../../../lib/create/communityPlace";
import type { CreateFlowState } from "../types";

/** What a draft holds about the place. */
export type SavedPlace = Pick<
  CreateFlowState,
  "communityLocation" | "communityPlace"
>;

/** The place question while someone is on it. */
export type PlaceAnswer = {
  words: string;
  /** `own` keeps the words as written. `null` is typed and not settled yet. */
  picked: CommunityPlace | "own" | null;
};

/** The question as a saved draft fills it. */
export function placeAnswerFrom(saved: SavedPlace): PlaceAnswer {
  const words = saved.communityLocation ?? "";
  if (!words.trim()) return { words: "", picked: null };
  return { words, picked: placeOf(saved) ?? "own" };
}

export type PlaceButton = "skip" | "confirm" | "confirmPlace";

/**
 * What the main button says. It says Skip only when a press leaves the saved
 * place as it is, so never over an emptied field that still has one saved.
 */
export function placeButton(
  { words, picked }: PlaceAnswer,
  saved: SavedPlace,
  fromCard: boolean,
): PlaceButton {
  if (picked) return "confirmPlace";
  if (fromCard) return "confirm";
  const removesPlace =
    !words.trim() && Boolean(saved.communityLocation?.trim());
  return removesPlace ? "confirmPlace" : "skip";
}

/**
 * What the draft holds after the main button. An empty field removes the
 * place. Words that were neither picked nor kept change nothing on Skip, so a
 * place from before stays; with `keepWords` they are saved as written.
 */
export function savedPlaceAfter(
  { words, picked }: PlaceAnswer,
  saved: SavedPlace,
  keepWords: boolean,
): SavedPlace {
  const text = words.trim();
  if (!text) return { communityLocation: undefined, communityPlace: undefined };
  if (picked && picked !== "own") {
    return { communityLocation: picked.label, communityPlace: picked };
  }
  const typedBack = !picked && text === saved.communityLocation;
  if (typedBack || (!picked && !keepWords)) {
    return {
      communityLocation: saved.communityLocation,
      communityPlace: saved.communityPlace,
    };
  }
  return { communityLocation: text, communityPlace: undefined };
}
