import { describe, expect, it } from "vitest";
import { usesWizardFieldBlocksModalBody } from "../../lib/create/usesWizardFieldBlocksModalBody";
import type { CustomMethodCardFieldBlock } from "../../lib/create/customMethodCardFieldBlocks";

const valueId = "550e8400-e29b-41d4-a716-446655440000";
const blocks: CustomMethodCardFieldBlock[] = [
  { kind: "text", id: "b1", blockTitle: "T", placeholderText: "p" },
];

describe("usesWizardFieldBlocksModalBody", () => {
  it.each([
    ["nothing saved and no draft", undefined, null, false],
    ["blocks saved for another value", { other: blocks }, null, false],
    ["no blocks left and an empty draft", { [valueId]: [] }, [], false],
    ["saved blocks", { [valueId]: blocks }, null, true],
    ["a draft with blocks", {}, blocks, true],
  ])("with %s", (_case, fieldBlocksById, draftFieldBlocks, expected) => {
    expect(
      usesWizardFieldBlocksModalBody({
        valueId,
        fieldBlocksById,
        draftFieldBlocks,
      }),
    ).toBe(expected);
  });
});
