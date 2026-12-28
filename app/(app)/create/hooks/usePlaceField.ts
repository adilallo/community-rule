"use client";

import { useState, type ChangeEvent, type KeyboardEvent } from "react";
import {
  CREATE_FLOW_CITY_MAX_CHARS,
  clampCreateFlowField,
} from "../../../../lib/create/createFlowFieldLimits";
import type { PlaceChoicesProps } from "../components/PlaceChoices";
import type { PlaceAnswer } from "../utils/placeAnswer";
import {
  PLACE_SEARCH_MIN_CHARS,
  usePlaceSearch,
  type SearchPlaces,
} from "./usePlaceSearch";

/** What the field says when Enter comes before a pick. */
type NotPickedWords = { notPicked: string; tooShort: string };

/**
 * The place question: a field with a search, and the places to pick under it.
 * They come apart because the places stand where they cannot move the field.
 *
 * @param answer - What stands in the field and what is picked.
 * @param onChange - Called with the next answer.
 * @param searchPlaces - Must be the same function on every render.
 * @param words - What the field says when Enter comes before a pick.
 * @param onEnter - Enter on an empty field or a picked place.
 * @returns Props for a `TextInput` and for `PlaceChoices`.
 *
 * @example
 * const { input, choices } = usePlaceField({ answer, onChange, searchPlaces, words });
 */
export function usePlaceField({
  answer,
  onChange,
  searchPlaces,
  words: { notPicked, tooShort },
  onEnter,
}: {
  answer: PlaceAnswer;
  onChange: (_answer: PlaceAnswer) => void;
  searchPlaces: SearchPlaces;
  words: NotPickedWords;
  onEnter?: (_field: HTMLInputElement) => void;
}): {
  input: {
    value: string;
    maxLength: number;
    autoComplete: string;
    onChange: (_event: ChangeEvent<HTMLInputElement>) => void;
    onKeyDown: (_event: KeyboardEvent<HTMLInputElement>) => void;
  };
  choices: PlaceChoicesProps;
} {
  const { words, picked } = answer;
  const [timesAskedToPick, setTimesAskedToPick] = useState(0);
  const search = usePlaceSearch(words, picked !== null, searchPlaces);
  const text = words.trim();

  const change = (next: PlaceAnswer) => {
    setTimesAskedToPick(0);
    onChange(next);
  };

  let reminder: string | null = null;
  if (timesAskedToPick > 0) {
    reminder = text.length < PLACE_SEARCH_MIN_CHARS ? tooShort : notPicked;
  }

  return {
    input: {
      value: words,
      maxLength: CREATE_FLOW_CITY_MAX_CHARS,
      autoComplete: "off",
      onChange: (event) =>
        change({
          words: clampCreateFlowField(
            event.target.value,
            CREATE_FLOW_CITY_MAX_CHARS,
          ),
          picked: null,
        }),
      onKeyDown: (event) => {
        if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
        event.preventDefault();
        if (text && !picked) setTimesAskedToPick((times) => times + 1);
        else onEnter?.(event.currentTarget);
      },
    },
    choices: {
      search,
      text,
      picked,
      reminder,
      timesReminded: timesAskedToPick,
      onPick: (place) => change({ words: place.label, picked: place }),
      onKeep: () => change({ words: text, picked: "own" }),
    },
  };
}
