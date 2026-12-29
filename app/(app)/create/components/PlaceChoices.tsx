"use client";

import { useMessages } from "../../../contexts/MessagesContext";
import Chip from "../../../components/controls/Chip";
import type { CommunityPlace } from "../../../../lib/create/communityPlace";
import type { PlaceSearch } from "../hooks/usePlaceSearch";
import type { PlaceAnswer } from "../utils/placeAnswer";

export interface PlaceChoicesProps {
  search: PlaceSearch;
  /** What stands in the field. */
  text: string;
  picked: PlaceAnswer["picked"];
  /** Why Enter did nothing. */
  reminder: string | null;
  timesReminded: number;
  onPick: (_place: CommunityPlace) => void;
  onKeep: () => void;
}

const LINE =
  "measure-small text-small-paragraph text-[color:var(--color-content-default-tertiary)] [overflow-wrap:anywhere]";
/**
 * Reaches 44 high around a 30 high chip without moving anything. `card-edge`
 * draws the chip's line with `::before`.
 */
const PRESS_AREA =
  "relative after:absolute after:inset-x-0 after:-inset-y-[7px]";

/**
 * Whether own words can also be kept while places match. Without it someone
 * whose town only shares its name with a match has to type on to keep it.
 */
const KEEP_BESIDE_MATCHES: boolean = false;

/** A place can hold `$&`, which a plain replacement text would act on. */
const withWords = (template: string, words: string) =>
  template.replace("{words}", () => words);

type PlaceCopy = ReturnType<
  typeof useMessages
>["create"]["community"]["communityPlace"];

function messageFor(
  copy: PlaceCopy,
  search: PlaceSearch,
  text: string,
  failed: string,
) {
  if (search.status === "none") return withWords(copy.notListed, text);
  return search.status === "failed" ? failed : null;
}

function spokenFor(
  copy: PlaceCopy,
  search: PlaceSearch,
  message: string | null,
) {
  if (search.status === "idle" || !search.isCurrent) return "";
  if (search.status !== "matches") return message;
  const { length } = search.places;
  return length === 1
    ? copy.oneMatch
    : copy.manyMatches.replace("{count}", String(length));
}

/**
 * Figma: "Create Community / Place" (29055:632012). The places that match, or
 * the words to keep when none does.
 */
export function PlaceChoices({
  search,
  text,
  picked,
  reminder,
  timesReminded,
  failedMessage,
  onPick,
  onKeep,
}: PlaceChoicesProps & {
  /** What it says when the search did not work. */
  failedMessage?: string;
}) {
  const copy = useMessages().create.community.communityPlace;
  const message = messageFor(
    copy,
    search,
    text,
    failedMessage ?? copy.searchFailed,
  );
  let places: CommunityPlace[] = [];
  if (search.status === "matches") places = search.places;
  // A place from an earlier visit, before anything is typed.
  else if (picked && picked !== "own") places = [picked];
  const canKeep =
    message !== null ||
    picked === "own" ||
    (KEEP_BESIDE_MATCHES && places.length > 0 && !picked);

  return (
    <div className="flex w-full flex-col gap-[var(--space-300)]">
      {message ? <p className={LINE}>{message}</p> : null}
      {reminder ? <p className={LINE}>{reminder}</p> : null}
      {/* The lines above change with every letter. This waits for the answer. */}
      <p aria-live="polite" className="sr-only">
        {/* Words that stay the same are only read again as a new element. */}
        <span key={timesReminded}>
          {reminder ?? (picked ? "" : spokenFor(copy, search, message))}
        </span>
      </p>
      {places.length > 0 || canKeep ? (
        <div
          role="group"
          aria-label={copy.matchesLabel}
          className="flex flex-wrap gap-x-[var(--space-200)] gap-y-[14px]"
        >
          {places.map((place) => (
            <Chip
              key={place.id}
              label={place.label}
              selected={
                picked !== null && picked !== "own" && picked.id === place.id
              }
              className={PRESS_AREA}
              onClick={() => onPick(place)}
            />
          ))}
          {canKeep ? (
            <Chip
              key="own"
              label={withWords(copy.keep, text)}
              selected={picked === "own"}
              className={PRESS_AREA}
              onClick={onKeep}
            />
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
