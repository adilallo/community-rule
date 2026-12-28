import { describe, expect, it } from "vitest";
import {
  placeAnswerFrom,
  placeButton,
  savedPlaceAfter,
  type PlaceAnswer,
  type SavedPlace,
} from "../../app/(app)/create/utils/placeAnswer";
import { BOULDER_COLORADO, LEEDS } from "../fixtures/places";

const listed: SavedPlace = {
  communityLocation: "Boulder, Colorado",
  communityPlace: BOULDER_COLORADO,
};
/** From before places could be picked. */
const typed: SavedPlace = { communityLocation: "Front Range" };
const nothing = { communityLocation: undefined, communityPlace: undefined };

describe("placeAnswerFrom", () => {
  it("starts empty without a place", () => {
    const empty = { words: "", picked: null };
    expect(placeAnswerFrom({})).toEqual(empty);
    expect(placeAnswerFrom({ communityLocation: "  " })).toEqual(empty);
    expect(placeAnswerFrom({ communityPlace: BOULDER_COLORADO })).toEqual(
      empty,
    );
  });

  it("shows a listed place as picked and older words as kept", () => {
    expect(placeAnswerFrom(listed).picked).toBe(BOULDER_COLORADO);
    expect(placeAnswerFrom(typed)).toEqual({
      words: "Front Range",
      picked: "own",
    });
  });

  it("does not count a place whose words were changed in an older tab", () => {
    expect(
      placeAnswerFrom({ ...listed, communityLocation: "Leeds" }).picked,
    ).toBe("own");
  });
});

describe("placeButton", () => {
  it("follows the pick and where the question was opened", () => {
    const open = { words: "Boul", picked: null };
    expect(placeButton(open, {}, false)).toBe("skip");
    expect(placeButton(open, listed, false)).toBe("skip");
    expect(placeButton(open, listed, true)).toBe("confirm");
    expect(placeButton({ words: "Leeds", picked: "own" }, {}, false)).toBe(
      "confirmPlace",
    );
    expect(placeButton({ words: LEEDS.label, picked: LEEDS }, {}, true)).toBe(
      "confirmPlace",
    );
  });

  it.each(["", "   "])("confirms an emptied field (%j)", (words) => {
    const empty = { words, picked: null };
    expect(placeButton(empty, listed, false)).toBe("confirmPlace");
    expect(placeButton(empty, typed, false)).toBe("confirmPlace");
    expect(placeButton(empty, listed, true)).toBe("confirm");
    expect(placeButton(empty, {}, false)).toBe("skip");
    expect(placeButton(empty, { communityLocation: " " }, false)).toBe("skip");
  });

  it("never says Skip when a press would change what is saved", () => {
    const answers: PlaceAnswer[] = [
      { words: "", picked: null },
      { words: "Den", picked: null },
      { words: "Den", picked: "own" },
      { words: LEEDS.label, picked: LEEDS },
    ];
    for (const saved of [{}, typed, listed])
      for (const answer of answers)
        if (placeButton(answer, saved, false) === "skip")
          expect(savedPlaceAfter(answer, saved, false)).toEqual({
            ...nothing,
            ...saved,
          });
  });
});

describe("savedPlaceAfter", () => {
  it("saves a picked place with its words", () => {
    expect(
      savedPlaceAfter({ words: LEEDS.label, picked: LEEDS }, listed, false),
    ).toEqual({ communityLocation: LEEDS.label, communityPlace: LEEDS });
  });

  it("saves kept words without a place", () => {
    expect(
      savedPlaceAfter({ words: " Front Range ", picked: "own" }, listed, false),
    ).toEqual({ communityLocation: "Front Range", communityPlace: undefined });
  });

  it("leaves a place typed in an older draft alone", () => {
    const after = savedPlaceAfter(placeAnswerFrom(typed), typed, false);
    expect(after).toEqual({ ...typed, communityPlace: undefined });
  });

  it.each([
    ["an older draft", typed],
    ["a listed place", listed],
  ])("keeps %s when other words are skipped", (_name, saved) => {
    expect(
      savedPlaceAfter({ words: "Den", picked: null }, saved, false),
    ).toEqual({ communityPlace: undefined, ...saved });
  });

  it("saves nothing when words are skipped and there was no place", () => {
    expect(savedPlaceAfter({ words: "Den", picked: null }, {}, false)).toEqual(
      nothing,
    );
  });

  it.each([false, true])(
    "removes the place once the field is cleared (from the card: %s)",
    (fromCard) => {
      for (const words of ["", "   "]) {
        const empty = { words, picked: null };
        expect(savedPlaceAfter(empty, typed, fromCard)).toEqual(nothing);
        expect(savedPlaceAfter(empty, listed, fromCard)).toEqual(nothing);
      }
    },
  );

  it("saves words from the card as written", () => {
    expect(
      savedPlaceAfter({ words: "Den ", picked: null }, listed, true),
    ).toEqual({ communityLocation: "Den", communityPlace: undefined });
  });

  it("keeps the listed place when the same words are typed again", () => {
    expect(
      savedPlaceAfter(
        { words: "Boulder, Colorado", picked: null },
        listed,
        true,
      ),
    ).toEqual(listed);
  });
});
