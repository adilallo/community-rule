import { describe, expect, it } from "vitest";
import type { CreateFlowState } from "../../app/(app)/create/types";
import { placeOf, type CommunityPlace } from "../../lib/create/communityPlace";
import {
  createFlowStateHasProgress,
  sameCreateFlowDraftSnapshot,
} from "../../lib/create/draftHydrationUtils";
import { createFlowStateSchema } from "../../lib/server/validation/createFlowSchemas";

const boulder: CommunityPlace = {
  id: 5574991,
  label: "Boulder, Colorado",
  name: "Boulder",
  county: "Boulder County",
  state: "Colorado",
  country: "United States",
};

const picked: CreateFlowState = {
  title: "Juniper Street Food Share",
  communityLocation: "Boulder, Colorado",
  communityPlace: boulder,
};
const ownWords: CreateFlowState = {
  title: "Juniper Street Food Share",
  communityLocation: "Boulder, near the creek",
};
const leftBehind: CreateFlowState = { ...ownWords, communityPlace: boulder };

/** As a draft is saved: sent as JSON, checked, stored as JSON. */
function savedDraft(draft: unknown): unknown {
  const sent = JSON.parse(JSON.stringify(draft));
  return JSON.parse(JSON.stringify(createFlowStateSchema.parse(sent)));
}

describe("placeOf", () => {
  it("gives the picked place while its label is the text", () => {
    expect(placeOf(picked)).toEqual(boulder);
  });

  it.each<[string, CreateFlowState]>([
    [
      "the text changed by one letter",
      { ...picked, communityLocation: "Boulder, Colorad" },
    ],
    ["the text removed", { communityPlace: boulder }],
    ["no place", ownWords],
    ["an empty draft", {}],
  ])("gives none for %s", (_name, state) => {
    expect(placeOf(state)).toBeNull();
  });
});

describe("a saved draft", () => {
  it("keeps the picked place, also where it has no county or state", () => {
    expect(savedDraft(picked)).toEqual(picked);
    const country = {
      id: 798544,
      label: "Poland",
      name: "Poland",
      county: null,
      state: null,
      country: "Poland",
    };
    const draft = { communityLocation: "Poland", communityPlace: country };
    expect(savedDraft(draft)).toEqual(draft);
  });

  it("keeps the words and drops a place left behind", () => {
    expect(savedDraft(leftBehind)).toEqual(ownWords);
  });

  it.each<[string, unknown]>([
    ["no number", { ...boulder, id: undefined }],
    ["a number written as text", { ...boulder, id: "5574991" }],
    ["a label that is too long", { ...boulder, label: "x".repeat(201) }],
    ["only a number", 5574991],
    ["null", null],
  ])("is saved without the place when it has %s", (_name, communityPlace) => {
    const { communityPlace: _place, ...words } = picked;
    expect(savedDraft({ ...words, communityPlace })).toEqual(words);
  });

  it("keeps only the known fields of a place", () => {
    const communityPlace = { ...boulder, population: 108_250 };
    expect(savedDraft({ ...picked, communityPlace })).toEqual(picked);
  });
});

describe("comparing two drafts", () => {
  it("sees no difference in a place left behind, and no progress in it", () => {
    expect(sameCreateFlowDraftSnapshot(leftBehind, ownWords)).toBe(true);
    expect(createFlowStateHasProgress({ communityPlace: boulder })).toBe(false);
  });

  it("sees a difference when only one of them has the picked place", () => {
    const typed = { ...picked, communityPlace: undefined };
    expect(sameCreateFlowDraftSnapshot(picked, typed)).toBe(false);
  });
});
