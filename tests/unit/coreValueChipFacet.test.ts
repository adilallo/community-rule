import { describe, expect, it } from "vitest";
import {
  addCoreValueToDraft,
  deselectCoreValueInDraft,
  keepCoreValueInDraft,
  putBackCoreValueInDraft,
} from "../../lib/create/coreValueChipFacet";
import type { CustomMethodCardFieldBlock } from "../../lib/create/customMethodCardFieldBlocks";
import type { CreateFlowState } from "../../app/(app)/create/types";

const details = { meaning: "We act on it.", signals: "We stop." };
const words = (label: string) => ({ label, details, blocks: null });

const draft: CreateFlowState = {
  selectedCoreValueIds: ["trust"],
  coreValuesChipsSnapshot: [
    { id: "care", label: "Care", state: "unselected" },
    { id: "trust", label: "Trust", state: "selected" },
  ],
  coreValueDetailsByChipId: { trust: { meaning: "Kept", signals: "" } },
};

describe("addCoreValueToDraft", () => {
  it("saves the pick, its chip and its words together", () => {
    expect(addCoreValueToDraft(draft, "care", words("Care"))).toEqual({
      selectedCoreValueIds: ["care", "trust"],
      coreValuesChipsSnapshot: [
        { id: "care", label: "Care", state: "selected" },
        { id: "trust", label: "Trust", state: "selected" },
      ],
      coreValueDetailsByChipId: {
        trust: { meaning: "Kept", signals: "" },
        care: details,
      },
    });
  });

  it("puts a value the person wrote first in the list", () => {
    const patch = addCoreValueToDraft(draft, "own-1", words("Rest"));
    expect(patch?.coreValuesChipsSnapshot?.map((row) => row.label)).toEqual([
      "Rest",
      "Care",
      "Trust",
    ]);
    expect(patch?.selectedCoreValueIds).toEqual(["own-1", "trust"]);
  });

  it("adds the first value to a draft with no values yet", () => {
    expect(addCoreValueToDraft({}, "care", words("Care"))).toEqual({
      selectedCoreValueIds: ["care"],
      coreValuesChipsSnapshot: [
        { id: "care", label: "Care", state: "selected" },
      ],
      coreValueDetailsByChipId: { care: details },
    });
  });

  it("saves new words on a picked value without moving or repeating it", () => {
    const patch = addCoreValueToDraft(
      { ...draft, selectedCoreValueIds: ["trust", "care"] },
      "care",
      words("Care"),
    );
    expect(patch?.selectedCoreValueIds).toEqual(["trust", "care"]);
    expect(patch?.coreValuesChipsSnapshot).toHaveLength(2);
    expect(patch?.coreValueDetailsByChipId?.care).toEqual(details);
  });

  it("adds nothing past six, and still saves words on a picked value", () => {
    const full: CreateFlowState = {
      selectedCoreValueIds: ["a", "b", "c", "d", "e", "f"],
    };
    expect(addCoreValueToDraft(full, "g", words("G"))).toBeNull();
    expect(
      addCoreValueToDraft(full, "f", words("F"))?.coreValueDetailsByChipId,
    ).toEqual({ f: details });
  });

  it("does not change the draft it was given", () => {
    const before = structuredClone(draft);
    addCoreValueToDraft(draft, "care", words("Care"));
    expect(draft).toEqual(before);
  });
});

describe("keepCoreValueInDraft", () => {
  it("puts a value the person wrote first in the list, not picked", () => {
    expect(keepCoreValueInDraft(draft, "own-1", words("Rest"))).toEqual({
      coreValuesChipsSnapshot: [
        { id: "own-1", label: "Rest", state: "unselected" },
        ...draft.coreValuesChipsSnapshot!,
      ],
      coreValueDetailsByChipId: {
        ...draft.coreValueDetailsByChipId,
        "own-1": details,
      },
    });
  });

  it("keeps the words and sections of a library value in its place", () => {
    const blocks: CustomMethodCardFieldBlock[] = [
      { kind: "text", id: "t", blockTitle: "Where", placeholderText: "Here" },
    ];
    const patch = keepCoreValueInDraft(draft, "care", {
      ...words("Care"),
      blocks,
    });
    expect(patch.coreValuesChipsSnapshot).toEqual(
      draft.coreValuesChipsSnapshot,
    );
    expect(patch.coreValueDetailsByChipId?.care).toEqual(details);
    expect(patch.customMethodCardFieldBlocksById).toEqual({ care: blocks });
  });

  it("keeps words when six are picked", () => {
    const full: CreateFlowState = {
      selectedCoreValueIds: ["a", "b", "c", "d", "e", "f"],
    };
    const patch = keepCoreValueInDraft(full, "g", words("G"));
    expect(patch.coreValueDetailsByChipId).toEqual({ g: details });
    expect(patch).not.toHaveProperty("selectedCoreValueIds");
  });
});

describe("Deselect and Undo", () => {
  const picked = (...ids: string[]): CreateFlowState => ({
    selectedCoreValueIds: ids,
    coreValuesChipsSnapshot: ids.map((id) => ({
      id,
      label: id.toUpperCase(),
      state: "selected",
    })),
  });

  /** Takes a value out, lets something else happen, and presses Undo. */
  function roundTrip(
    before: CreateFlowState,
    id: string,
    staysInList: boolean,
    meanwhile: (
      _state: CreateFlowState,
    ) => Partial<CreateFlowState> | null = () => null,
  ) {
    const { patch, removed } = deselectCoreValueInDraft(
      before,
      id,
      staysInList,
    );
    const out = { ...before, ...patch };
    const now = { ...out, ...meanwhile(out) };
    const back = putBackCoreValueInDraft(now, removed);
    return { out, back: back && { ...now, ...back } };
  }

  const pick = (id: string) => (state: CreateFlowState) =>
    addCoreValueToDraft(state, id, words(id.toUpperCase()));

  it.each([
    ["a", true],
    ["b", true],
    ["c", true],
    ["a", false],
    ["b", false],
    ["c", false],
  ])(
    "restores %s exactly, when it stays in the list: %s",
    (id, staysInList) => {
      const before: CreateFlowState = {
        ...picked("a", "b", "c"),
        coreValueDetailsByChipId: { a: details, b: details, c: details },
        customMethodCardFieldBlocksById: {
          [id]: [
            {
              kind: "text",
              id: "t",
              blockTitle: "Where",
              placeholderText: "Here",
            },
          ],
        },
      };
      const { out, back } = roundTrip(before, id, staysInList);
      expect(out.selectedCoreValueIds).not.toContain(id);
      expect(out.coreValuesChipsSnapshot).toHaveLength(staysInList ? 3 : 2);
      expect(back).toEqual(before);
    },
  );

  it("keeps its place among the others when one was added in between", () => {
    const { back } = roundTrip(picked("a", "b", "c"), "b", false, pick("new"));
    expect(back?.selectedCoreValueIds).toEqual(["new", "a", "b", "c"]);
    expect(back?.coreValuesChipsSnapshot?.map((row) => row.id)).toEqual([
      "new",
      "a",
      "b",
      "c",
    ]);
    expect(back?.coreValueDetailsByChipId?.new).toEqual(details);
  });

  it("can't go back once six are picked again", () => {
    const six = picked("a", "b", "c", "d", "e", "f");
    expect(roundTrip(six, "c", false).back).toEqual(six);
    expect(roundTrip(six, "c", false, pick("new")).back).toBeNull();
  });

  it("goes back to the seven that a copied Rule came with", () => {
    const seven = picked("a", "b", "c", "d", "e", "f", "g");
    expect(roundTrip(seven, "c", false).back).toEqual(seven);
  });

  it("can't go back once it is picked again", () => {
    expect(roundTrip(picked("a", "b"), "a", false, pick("a")).back).toBeNull();
  });
});
