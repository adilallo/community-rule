import { describe, expect, it } from "vitest";
import { migrateLegacyCreateFlowState } from "../../lib/create/migrateLegacyCreateFlowState";
import { groupAnswersFromCreateFlowState } from "../../lib/create/groupAnswers";

describe("maturity and chip aliases", () => {
  it("scores one maturity answer and keeps a draft that stored several", () => {
    const draft = migrateLegacyCreateFlowState({
      selectedMaturityIds: ["1", "2", "4"],
      selectedOrganizationTypeIds: ["1"],
    });
    expect(draft.selectedMaturityIds).toEqual([
      "earlyStage",
      "growthStage",
      "established",
    ]);
    expect(draft.selectedOrganizationTypeIds).toEqual(["workersCoop"]);
    const answers = groupAnswersFromCreateFlowState(draft);
    expect(answers.stage).toBe("earlyStage");
    expect(answers.mainKind).toBe("workersCoop");
  });

  it("counts a typed main kind as Other and keeps listed kinds as other kinds", () => {
    const answers = groupAnswersFromCreateFlowState({
      selectedCommunitySizeIds: ["sixToFifteen"],
      selectedOrganizationTypeIds: ["custom-tenants-union", "workersCoop"],
    });
    expect(answers.mainKind).toBe("other");
    expect(answers.otherKinds).toEqual(["workersCoop"]);
  });

  it("passes ticked setup answers through as traits", () => {
    const answers = groupAnswersFromCreateFlowState({
      setupTraits: { employer: true, records: false },
    });
    expect(answers.traits).toEqual({ employer: true, records: false });
  });

  it("loads Enterprise and Larger organization as Established", () => {
    const fromId = migrateLegacyCreateFlowState({
      selectedMaturityIds: ["4"],
      communityStructureChipSnapshots: {
        maturity: [
          { id: "1", label: "Early stage", state: "unselected" },
          { id: "2", label: "Growth stage", state: "unselected" },
          { id: "3", label: "Established", state: "unselected" },
          { id: "4", label: "Enterprise", state: "selected" },
        ],
      },
    });
    expect(fromId.selectedMaturityIds).toEqual(["established"]);
    expect(
      fromId.communityStructureChipSnapshots?.maturity?.find(
        (row) => row.id === "established",
      )?.label,
    ).toBe("Established");

    const fromLabel = migrateLegacyCreateFlowState({
      selectedMaturityIds: ["larger-organization"],
      communityStructureChipSnapshots: {
        maturity: [
          { id: "larger-organization", label: "Larger organization", state: "selected" },
        ],
      },
    });
    expect(fromLabel.selectedMaturityIds).toEqual(["established"]);
  });

  it("keeps the worker co-op pick when the label was Worker cooperative", () => {
    const draft = migrateLegacyCreateFlowState({
      selectedOrganizationTypeIds: ["1"],
      communityStructureChipSnapshots: {
        organizationTypes: [
          { id: "1", label: "Worker cooperative", state: "selected" },
        ],
      },
    });
    expect(draft.selectedOrganizationTypeIds).toEqual(["workersCoop"]);
    expect(
      draft.communityStructureChipSnapshots?.organizationTypes?.find(
        (row) => row.id === "workersCoop",
      )?.label,
    ).toBe("Worker co-op");
  });

  it("keeps a typed kind picked when its words match a kind in the list", () => {
    const draft = migrateLegacyCreateFlowState({
      selectedOrganizationTypeIds: ["typed-kind", "typed-other"],
      communityStructureChipSnapshots: {
        organizationTypes: [
          { id: "typed-kind", label: "Collective", state: "selected" },
        ],
        otherOrganizationTypes: [
          { id: "forProfit", label: "For profit business", state: "unselected" },
          { id: "typed-other", label: "Choir", state: "selected" },
        ],
      },
    });
    expect(draft.selectedOrganizationTypeIds).toEqual([
      "collective",
      "typed-other",
    ]);
    expect(
      draft.communityStructureChipSnapshots?.organizationTypes?.find(
        (row) => row.id === "collective",
      )?.state,
    ).toBe("selected");
    expect(groupAnswersFromCreateFlowState(draft).mainKind).toBe("collective");
  });

  it("shows the current name on a saved other kind and keeps typed ones", () => {
    const draft = migrateLegacyCreateFlowState({
      communityStructureChipSnapshots: {
        otherOrganizationTypes: [
          { id: "forProfit", label: "For profit business", state: "selected" },
          { id: "typed-other", label: "Choir", state: "selected" },
        ],
      },
    });
    expect(draft.communityStructureChipSnapshots?.otherOrganizationTypes).toEqual([
      { id: "forProfit", label: "For-profit business", state: "selected" },
      { id: "typed-other", label: "Choir", state: "selected" },
    ]);
  });
});
