import { describe, expect, it } from "vitest";
import { addCoreValueToDraft } from "../../lib/create/coreValueChipFacet";
import type { CreateFlowState } from "../../app/(app)/create/types";

const details = { meaning: "We act on it.", signals: "We stop." };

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
    expect(
      addCoreValueToDraft(draft, { id: "care", label: "Care", details }),
    ).toEqual({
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
    const patch = addCoreValueToDraft(draft, {
      id: "own-1",
      label: "Rest",
      details,
    });
    expect(patch?.coreValuesChipsSnapshot?.map((row) => row.label)).toEqual([
      "Rest",
      "Care",
      "Trust",
    ]);
    expect(patch?.selectedCoreValueIds).toEqual(["own-1", "trust"]);
  });

  it("adds the first value to a draft with no values yet", () => {
    expect(
      addCoreValueToDraft({}, { id: "care", label: "Care", details }),
    ).toEqual({
      selectedCoreValueIds: ["care"],
      coreValuesChipsSnapshot: [{ id: "care", label: "Care", state: "selected" }],
      coreValueDetailsByChipId: { care: details },
    });
  });

  it("saves new words on a picked value without moving or repeating it", () => {
    const patch = addCoreValueToDraft(
      { ...draft, selectedCoreValueIds: ["trust", "care"] },
      { id: "care", label: "Care", details },
    );
    expect(patch?.selectedCoreValueIds).toEqual(["trust", "care"]);
    expect(patch?.coreValuesChipsSnapshot).toHaveLength(2);
    expect(patch?.coreValueDetailsByChipId?.care).toEqual(details);
  });

  it("adds nothing past six, and still saves words on a picked value", () => {
    const full: CreateFlowState = {
      selectedCoreValueIds: ["a", "b", "c", "d", "e", "f"],
    };
    expect(
      addCoreValueToDraft(full, { id: "g", label: "G", details }),
    ).toBeNull();
    expect(
      addCoreValueToDraft(full, { id: "f", label: "F", details })
        ?.coreValueDetailsByChipId,
    ).toEqual({ f: details });
  });

  it("does not change the draft it was given", () => {
    const before = structuredClone(draft);
    addCoreValueToDraft(draft, { id: "care", label: "Care", details });
    expect(draft).toEqual(before);
  });
});
