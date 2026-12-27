"use client";

import { useEffect, useState } from "react";
import type { CommunityPlace } from "../../../../lib/create/communityPlace";

/**
 * Resolves to an empty list when nothing matches, and rejects when the search
 * itself did not work.
 */
export type SearchPlaces = (
  _text: string,
  _signal: AbortSignal,
) => Promise<CommunityPlace[]>;

type PlaceSearchResult =
  | { status: "matches"; text: string; places: CommunityPlace[] }
  | { status: "none" | "failed"; text: string };

export type PlaceSearch =
  | { status: "idle" }
  | (PlaceSearchResult & {
      /** False while the letters typed since then are still being looked up. */
      isCurrent: boolean;
    });

export const PLACE_SEARCH_MIN_CHARS = 2;
const WAIT_AFTER_TYPING_MS = 200;
/** After this someone may as well keep their own words. */
const GIVE_UP_MS = 5000;

const startsWith = (text: string, start: string) =>
  text.toLowerCase().startsWith(start.toLowerCase());

/** Whether an answer for `asked` still says something about `text`. */
function stillFits({ status, text: asked }: PlaceSearchResult, text: string) {
  return (
    startsWith(text, asked) || (status === "matches" && startsWith(asked, text))
  );
}

/**
 * Looks up places while someone types. An answer for older letters is dropped,
 * and so is one that arrives after a pick. A search that failed is tried again
 * once the browser is back online.
 *
 * @param text - What stands in the field.
 * @param isPicked - Holds the search, and leaves what it found in place.
 * @param searchPlaces - Must be the same function on every render.
 * @returns What the last search found, for as long as it fits the text.
 *
 * @example
 * const search = usePlaceSearch(answer.words, answer.picked !== null, searchPlaces);
 */
export function usePlaceSearch(
  text: string,
  isPicked: boolean,
  searchPlaces: SearchPlaces,
): PlaceSearch {
  const [found, setFound] = useState<PlaceSearchResult | null>(null);
  const [timesBackOnline, setTimesBackOnline] = useState(0);
  const asked = text.trim();
  const hasFailed =
    !isPicked && found?.status === "failed" && found.text === asked;

  useEffect(() => {
    if (!hasFailed) return undefined;
    const searchAgain = () => setTimesBackOnline((times) => times + 1);
    window.addEventListener("online", searchAgain);
    return () => window.removeEventListener("online", searchAgain);
  }, [hasFailed]);

  useEffect(() => {
    if (isPicked || asked.length < PLACE_SEARCH_MIN_CHARS) return undefined;
    const controller = new AbortController();
    const { signal } = controller;
    let giveUp: ReturnType<typeof setTimeout> | undefined;
    const finish = (result: PlaceSearchResult) => {
      if (signal.aborted) return;
      controller.abort();
      clearTimeout(giveUp);
      setFound(result);
    };
    const wait = setTimeout(() => {
      giveUp = setTimeout(
        () => finish({ status: "failed", text: asked }),
        GIVE_UP_MS,
      );
      searchPlaces(asked, signal).then(
        (places) =>
          finish(
            places.length > 0
              ? { status: "matches", text: asked, places }
              : { status: "none", text: asked },
          ),
        () => finish({ status: "failed", text: asked }),
      );
    }, WAIT_AFTER_TYPING_MS);
    return () => {
      clearTimeout(wait);
      clearTimeout(giveUp);
      controller.abort();
    };
  }, [asked, isPicked, searchPlaces, timesBackOnline]);

  if (!found) return { status: "idle" };
  if (isPicked) return { ...found, isCurrent: true };
  if (asked.length < PLACE_SEARCH_MIN_CHARS || !stillFits(found, asked)) {
    return { status: "idle" };
  }
  return { ...found, isCurrent: found.text === asked };
}
