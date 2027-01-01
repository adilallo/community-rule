import { describe, it, expect } from "vitest";
import { migrateLegacyCreateFlowState } from "../../lib/create/migrateLegacyCreateFlowState";

describe("migrateLegacyCreateFlowState", () => {
  it("passes through object payloads", () => {
    const out = migrateLegacyCreateFlowState({
      title: "T",
      currentStep: "community-save",
    });
    expect(out.title).toBe("T");
    expect(out.currentStep).toBe("community-save");
  });

  it("drops the old words for changes instead of making them a message", () => {
    expect(
      migrateLegacyCreateFlowState({
        title: "T",
        howToSuggestChanges: "Email Maya",
        inviteMessage: "We meet Sunday.",
      }),
    ).toEqual({ title: "T", inviteMessage: "We meet Sunday." });
  });

  it("returns empty object for nullish input", () => {
    expect(migrateLegacyCreateFlowState(null)).toEqual({});
    expect(migrateLegacyCreateFlowState(undefined)).toEqual({});
  });

  it("renames legacy right-rail step to decision-approaches", () => {
    const out = migrateLegacyCreateFlowState({
      currentStep: "right-rail",
      title: "T",
    });
    expect(out.currentStep).toBe("decision-approaches");
    expect(out.title).toBe("T");
  });

  it.each([
    ["oneMember", "oneMember"],
    ["twoToFive", "twoToFive"],
    ["sixToTwelve", "sixToFifteen"],
    ["3", "sixToFifteen"],
  ])("keeps a draft's size %s as %s", (saved, size) => {
    const out = migrateLegacyCreateFlowState({
      currentStep: "decision-approaches",
      selectedCommunitySizeIds: [saved],
    });
    expect(out.selectedCommunitySizeIds).toEqual([size]);
    expect(out.currentStep).toBe("decision-approaches");
  });

  describe.each(["thirteenToOneHundred", "oneHundredToOneHundredK", "4", "5"])(
    "a draft with the old size %s",
    (saved) => {
      const sizeIn = (state: object) =>
        migrateLegacyCreateFlowState({
          selectedCommunitySizeIds: [saved],
          ...state,
        });

      it("opens the size question with nothing picked", () => {
        const out = sizeIn({ currentStep: "decision-approaches" });
        expect(out.selectedCommunitySizeIds).toEqual([]);
        expect(out.currentStep).toBe("community-size");
      });

      it("stays on a step that comes before the size question", () => {
        expect(sizeIn({ currentStep: "community-name" }).currentStep).toBe(
          "community-name",
        );
      });

      it("stays put for a template and for a finished Rule", () => {
        expect(
          sizeIn({
            currentStep: "review",
            pendingTemplateAction: { slug: "consensus", mode: "customize" },
          }).currentStep,
        ).toBe("review");
        expect(
          sizeIn({
            currentStep: "final-review",
            editingPublishedRuleId: "rule-1",
          }).currentStep,
        ).toBe("final-review");
        expect(sizeIn({ currentStep: "completed" }).currentStep).toBe(
          "completed",
        );
      });
    },
  );
});
