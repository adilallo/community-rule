import { describe, expect, it } from "vitest";
import { migrateLegacyCreateFlowState } from "../../lib/create/migrateLegacyCreateFlowState";
import { resolveCoreValueId, resolveMethodId } from "../../lib/create/idAliases";
import { createFlowStateFromPublishedRule } from "../../lib/create/publishedDocumentToCreateFlowState";
import { parsePublishedDocumentForCommunityRuleDisplay } from "../../lib/create/publishedDocumentToDisplaySections";

describe("deck id aliases", () => {
  it("maps old card ids onto the remade decks", () => {
    expect(resolveMethodId("membership", "open-access")).toEqual({
      deck: "membership",
      id: "open-admission",
    });
    expect(resolveMethodId("conflictManagement", "peer-mediation")).toEqual({
      deck: "conflictManagement",
      id: "conflict-ladder",
    });
    expect(resolveMethodId("decisionApproaches", "lazy-consensus")).toEqual({
      deck: "decisionApproaches",
      id: "lazy-consensus",
    });
  });

  it("moves a cut card to the card that now holds its content", () => {
    expect(resolveMethodId("decisionApproaches", "proof-of-work")).toEqual({
      deck: "decisionApproaches",
      id: "weighted-voting",
    });
  });

  it("migrates a saved draft's cards and core values", () => {
    const draft = migrateLegacyCreateFlowState({
      selectedMembershipMethodIds: ["open-access"],
      selectedConflictManagementIds: ["peer-mediation"],
      selectedCoreValueIds: ["1", "5", "36"],
      coreValuesChipsSnapshot: [
        { id: "1", label: "Accessibility", state: "selected" },
        { id: "5", label: "Altruism", state: "selected" },
        { id: "36", label: "Holocracy", state: "selected" },
      ],
    });
    expect(draft.selectedMembershipMethodIds).toEqual(["open-admission"]);
    expect(draft.selectedConflictManagementIds).toEqual(["conflict-ladder"]);
    expect(draft.selectedCoreValueIds).toEqual(["accessibility", "generosity"]);
    expect(resolveCoreValueId("36")).toBeNull();
    expect(draft.coreValuesChipsSnapshot?.map((row) => row.id)).toEqual([
      "accessibility",
      "generosity",
    ]);
    expect(draft.coreValuesChipsSnapshot?.[1]?.label).toBe("Generosity");
  });

  it("is safe to run twice", () => {
    const once = migrateLegacyCreateFlowState({
      selectedMembershipMethodIds: ["open-access"],
      selectedCoreValueIds: ["2"],
    });
    const twice = migrateLegacyCreateFlowState(once);
    expect(twice.selectedMembershipMethodIds).toEqual(once.selectedMembershipMethodIds);
    expect(twice.selectedCoreValueIds).toEqual(once.selectedCoreValueIds);
  });
});

describe("the renamed first decision card", () => {
  const savedText = {
    corePrinciple: "We sort every decision first.",
    applicableScope: ["Everyday decisions", "Sorting decisions"],
    selectedApplicableScope: ["Sorting decisions"],
    stepByStepInstructions: "Ask two questions, then act.",
    objectionsDeadlocks: "",
    consensusLevel: 0,
  };

  it("keeps the card picked and its words in a draft saved under the old id", () => {
    const draft = migrateLegacyCreateFlowState({
      selectedDecisionApproachIds: ["decision-speeds", "lazy-consensus"],
      decisionApproachDetailsById: { "decision-speeds": savedText },
    });
    expect(draft.selectedDecisionApproachIds).toEqual([
      "when-to-ask-the-group",
      "lazy-consensus",
    ]);
    expect(draft.decisionApproachDetailsById).toEqual({
      "when-to-ask-the-group": savedText,
    });
  });

  it("opens a finished Rule for editing with the card picked, and prints it as finished", () => {
    const document = {
      sections: [],
      coreValues: [],
      methodSelections: {
        decisionApproaches: [
          { id: "decision-speeds", label: "Decision speeds", sections: savedText },
        ],
      },
    };
    const editing = createFlowStateFromPublishedRule({
      id: "rule",
      title: "Sample Garden",
      summary: null,
      document,
    });
    expect(editing.selectedDecisionApproachIds).toEqual(["when-to-ask-the-group"]);
    expect(
      editing.decisionApproachDetailsById?.["when-to-ask-the-group"],
    ).toEqual(savedText);

    const printed = parsePublishedDocumentForCommunityRuleDisplay(document);
    const decisions = printed.find((s) => s.categoryName === "Decision-making");
    expect(decisions?.entries.map((e) => e.title)).toEqual(["Decision speeds"]);
    expect(JSON.stringify(decisions)).toContain("Ask two questions, then act.");
  });
});
