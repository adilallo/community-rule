import { describe, it, expect } from "vitest";
import {
  createFlowStateHasKeys,
  createFlowStateHasProgress,
  wouldEmptyCreateFlowDraft,
} from "../../lib/create/draftHydrationUtils";

describe("createFlowStateHasKeys", () => {
  it("returns false for empty object", () => {
    expect(createFlowStateHasKeys({})).toBe(false);
  });

  it("returns true when any key is present", () => {
    expect(createFlowStateHasKeys({ title: "x" })).toBe(true);
    expect(createFlowStateHasKeys({ currentStep: "community-name" })).toBe(
      true,
    );
  });
});

describe("createFlowStateHasProgress", () => {
  it("ignores a viewing-only step and preview fill", () => {
    expect(
      createFlowStateHasProgress({
        currentStep: "final-review",
        previewSurfaceColor: "hsl(12, 50%, 80%)",
      }),
    ).toBe(false);
  });

  it("treats picks, copy, and details as progress", () => {
    expect(createFlowStateHasProgress({ title: "Garden" })).toBe(true);
    expect(
      createFlowStateHasProgress({ selectedCoreValueIds: ["solidarity"] }),
    ).toBe(true);
  });
});

describe("wouldEmptyCreateFlowDraft", () => {
  it("is true when a remnant would replace a saved draft", () => {
    expect(
      wouldEmptyCreateFlowDraft(
        {
          currentStep: "final-review",
          previewSurfaceColor: "hsl(12, 50%, 80%)",
        },
        {
          title: "Garden",
          selectedCoreValueIds: ["solidarity"],
        },
      ),
    ).toBe(true);
  });

  it("is false when the incoming draft still has progress", () => {
    expect(
      wouldEmptyCreateFlowDraft(
        { title: "Garden coop" },
        { title: "Garden", selectedCoreValueIds: ["solidarity"] },
      ),
    ).toBe(false);
  });
});
