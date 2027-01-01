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

  describe.each([
    ["forProfit", "nonprofit"],
    ["nonprofit", "forProfit"],
  ])("a draft with %s before %s", (first, second) => {
    const row = (id: string, state: string) => ({ id, label: id, state });
    const ticked = (rows?: { id: string; state?: string }[]) =>
      rows?.filter(({ state }) => state === "selected").map(({ id }) => id);
    const draft = {
      selectedOrganizationTypeIds: [first, "collective", second],
      communityStructureChipSnapshots: {
        organizationTypes: [row(first, "selected"), row(second, "unselected")],
        otherOrganizationTypes: [
          row("collective", "selected"),
          row(second, "selected"),
        ],
      },
    };

    it("keeps the first and drops the other", () => {
      const out = migrateLegacyCreateFlowState(draft);
      const rows = out.communityStructureChipSnapshots;
      expect(out.selectedOrganizationTypeIds).toEqual([first, "collective"]);
      expect(ticked(rows?.organizationTypes)).toEqual([first]);
      expect(rows?.otherOrganizationTypes?.map(({ id }) => id)).toEqual([
        "collective",
        second,
      ]);
      expect(ticked(rows?.otherOrganizationTypes)).toEqual(["collective"]);
    });

    it("does the same under another main kind", () => {
      expect(
        migrateLegacyCreateFlowState({
          selectedOrganizationTypeIds: ["dao", first, second],
        }).selectedOrganizationTypeIds,
      ).toEqual(["dao", first]);
    });

    it("does the same without a main kind", () => {
      const { communityStructureChipSnapshots } = migrateLegacyCreateFlowState({
        selectedOrganizationTypeIds: [],
        communityStructureChipSnapshots: {
          otherOrganizationTypes: [
            row(first, "selected"),
            row(second, "selected"),
          ],
        },
      });
      expect(
        ticked(communityStructureChipSnapshots?.otherOrganizationTypes),
      ).toEqual([first]);
    });

    it("leaves both in a finished Rule that is edited", () => {
      const out = migrateLegacyCreateFlowState({
        ...draft,
        editingPublishedRuleId: "rule-1",
      });
      expect(out.selectedOrganizationTypeIds).toEqual(
        draft.selectedOrganizationTypeIds,
      );
      expect(
        ticked(out.communityStructureChipSnapshots?.otherOrganizationTypes),
      ).toEqual(["collective", second]);
    });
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
