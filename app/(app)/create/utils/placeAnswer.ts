/** One place from the list, as the search gives it. */
export type CommunityPlace = {
  id: number;
  /** The words for the chip, the field and the card. Never built from the parts. */
  label: string;
  name: string;
  county: string | null;
  state: string | null;
  country: string;
};

/** What a draft holds about the place. */
export type SavedPlace = {
  communityLocation?: string;
  communityPlace?: CommunityPlace;
};

/** The place question while someone is on it. */
export type PlaceAnswer = {
  words: string;
  /** `own` keeps the words as written. `null` is typed and not settled yet. */
  picked: CommunityPlace | "own" | null;
};

/**
 * The question as a saved draft fills it. A place only counts while it reads
 * like the saved words: a tab with an older version changes the words and
 * leaves the place behind.
 */
export function placeAnswerFrom({
  communityLocation = "",
  communityPlace,
}: SavedPlace): PlaceAnswer {
  if (!communityLocation.trim()) return { words: "", picked: null };
  return {
    words: communityLocation,
    picked:
      communityPlace?.label === communityLocation ? communityPlace : "own",
  };
}

export type PlaceButton = "skip" | "confirm" | "confirmPlace";

/** What the main button says. From the community card nothing is skipped. */
export function placeButton(
  { picked }: PlaceAnswer,
  fromCard: boolean,
): PlaceButton {
  if (picked) return "confirmPlace";
  return fromCard ? "confirm" : "skip";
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
