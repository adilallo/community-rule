import { describe, expect, it } from "vitest";
import { applyFinalReviewChipEditPatch } from "../../lib/create/applyFinalReviewChipEditPatch";
import type { CreateFlowState } from "../../app/(app)/create/types";
import type { FinalReviewChipEditPatch } from "../../app/(app)/create/components/FinalReviewChipEditModal";

describe("applyFinalReviewChipEditPatch", () => {
  it("creates the coreValueDetailsByChipId record when missing", () => {
    const patch: FinalReviewChipEditPatch = {
      overrideKey: "accessibility",
      value: { meaning: "Be welcoming.", signals: "Captions on videos." },
    };

    const result = applyFinalReviewChipEditPatch({}, patch);

    expect(result).toEqual({
      coreValueDetailsByChipId: {
        accessibility: {
          meaning: "Be welcoming.",
          signals: "Captions on videos.",
        },
      },
    });
  });

  it("keeps the words of the other values", () => {
    const state: CreateFlowState = {
      coreValueDetailsByChipId: {
        care: { meaning: "We look after each other.", signals: "Rides home." },
      },
    };

    const result = applyFinalReviewChipEditPatch(state, {
      overrideKey: "accessibility",
      value: { meaning: "Be welcoming.", signals: "Captions." },
    });

    expect(result.coreValueDetailsByChipId).toEqual({
      care: { meaning: "We look after each other.", signals: "Rides home." },
      accessibility: { meaning: "Be welcoming.", signals: "Captions." },
    });
  });

  it("overwrites the same value when it is saved again", () => {
    const result = applyFinalReviewChipEditPatch(
      {
        coreValueDetailsByChipId: {
          care: { meaning: "Old meaning", signals: "Old signals" },
        },
      },
      {
        overrideKey: "care",
        value: { meaning: "New meaning", signals: "New signals" },
      },
    );

    expect(result.coreValueDetailsByChipId).toEqual({
      care: { meaning: "New meaning", signals: "New signals" },
    });
  });

  it("keeps the old name when the new one is blank", () => {
    const result = applyFinalReviewChipEditPatch(
      {
        coreValuesChipsSnapshot: [
          { id: "1", label: "Accessibility", state: "selected" },
        ],
      },
      {
        overrideKey: "1",
        value: { meaning: "m", signals: "s" },
        chipLabel: "   ",
      },
    );

    expect(result).not.toHaveProperty("coreValuesChipsSnapshot");
  });

  it("updates coreValuesChipsSnapshot label when patch carries chipLabel", () => {
    const state: CreateFlowState = {
      coreValuesChipsSnapshot: [
        { id: "1", label: "Accessibility", state: "selected" },
      ],
      coreValueDetailsByChipId: { "1": { meaning: "m", signals: "s" } },
    };
    const patch: FinalReviewChipEditPatch = {
      overrideKey: "1",
      value: { meaning: "m2", signals: "s2" },
      chipLabel: "A11y renamed",
    };

    const result = applyFinalReviewChipEditPatch(state, patch);

    expect(result.coreValuesChipsSnapshot).toEqual([
      { id: "1", label: "A11y renamed", state: "selected" },
    ]);
    expect(result.coreValueDetailsByChipId).toEqual({
      "1": { meaning: "m2", signals: "s2" },
    });
  });

  it("merges customMethodCardFieldBlocksById for a core values patch", () => {
    const state: CreateFlowState = {
      customMethodCardFieldBlocksById: {
        other: [
          {
            kind: "text",
            id: "x",
            blockTitle: "T",
            placeholderText: "keep",
          },
        ],
      },
    };
    const patch: FinalReviewChipEditPatch = {
      overrideKey: "1",
      value: { meaning: "m", signals: "s" },
      customMethodCardFieldBlocks: [
        {
          kind: "text",
          id: "facet-meaning",
          blockTitle: "Meaning",
          placeholderText: "m",
        },
      ],
    };

    const result = applyFinalReviewChipEditPatch(state, patch);

    expect(result.customMethodCardFieldBlocksById).toEqual({
      other: state.customMethodCardFieldBlocksById?.other,
      "1": patch.customMethodCardFieldBlocks,
    });
  });
});
