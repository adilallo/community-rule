import { describe, expect, it } from "vitest";
import coreValues from "../../messages/en/create/customRule/coreValues.json";
import { migrateLegacyCreateFlowState } from "../../lib/create/migrateLegacyCreateFlowState";
import { resolveCoreValueId, resolveMethodId } from "../../lib/create/idAliases";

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

  it("shows the deck's current name on a value saved with an older one", () => {
    const draft = migrateLegacyCreateFlowState({
      selectedCoreValueIds: ["contribution", "28", "8"],
      coreValuesChipsSnapshot: [
        { id: "contribution", label: "Meritocracy", state: "selected" },
        { id: "28", label: "Fair Remuneration", state: "selected" },
        { id: "8", label: "Capacity Building", state: "selected" },
      ],
    });
    expect(draft.selectedCoreValueIds).toEqual([
      "contribution",
      "fair-pay",
      "capacity-building",
    ]);
    expect(draft.coreValuesChipsSnapshot).toEqual([
      { id: "contribution", label: "Contribution", state: "selected" },
      { id: "fair-pay", label: "Fair pay", state: "selected" },
      { id: "capacity-building", label: "Capacity building", state: "selected" },
    ]);
  });

  it("gives every deck value its current name, whatever was saved", () => {
    const draft = migrateLegacyCreateFlowState({
      coreValuesChipsSnapshot: coreValues.values.map((value) => ({
        id: value.id,
        label: `Old ${value.label}`,
        state: "unselected",
      })),
    });
    expect(
      draft.coreValuesChipsSnapshot?.map(({ id, label }) => ({ id, label })),
    ).toEqual(coreValues.values.map(({ id, label }) => ({ id, label })));
  });

  it("keeps the words on a value the community wrote, even an old deck name", () => {
    const rows = [
      { id: "7b0e8f0e-learning", label: "Learning", state: "selected" },
      { id: "7b0e8f0e-holocracy", label: "Holocracy", state: "selected" },
    ];
    const draft = migrateLegacyCreateFlowState({
      selectedCoreValueIds: rows.map((row) => row.id),
      coreValuesChipsSnapshot: rows,
    });
    expect(draft.coreValuesChipsSnapshot).toEqual(rows);
    expect(draft.selectedCoreValueIds).toEqual(rows.map((row) => row.id));
  });

  it("keeps the name and fields of a deck value the community customized", () => {
    const blocks = [
      { id: "b1", kind: "text" as const, blockTitle: "Meaning", placeholderText: "Ours" },
    ];
    const draft = migrateLegacyCreateFlowState({
      selectedCoreValueIds: ["57"],
      coreValuesChipsSnapshot: [
        { id: "57", label: "Everyone pitches in", state: "selected" },
      ],
      customMethodCardFieldBlocksById: { "57": blocks, other: [] },
    });
    expect(draft.coreValuesChipsSnapshot).toEqual([
      { id: "contribution", label: "Everyone pitches in", state: "selected" },
    ]);
    expect(draft.customMethodCardFieldBlocksById).toEqual({
      contribution: blocks,
      other: [],
    });
    expect(migrateLegacyCreateFlowState(draft)).toEqual(draft);
  });

  it("keeps the pick and its words when two old values became one", () => {
    const draft = migrateLegacyCreateFlowState({
      selectedCoreValueIds: ["16"],
      coreValuesChipsSnapshot: [
        { id: "9", label: "Collaboration", state: "unselected" },
        { id: "16", label: "Cooperation", state: "selected" },
      ],
      coreValueDetailsByChipId: {
        "9": { meaning: "Not picked", signals: "" },
        "16": { meaning: "Picked", signals: "" },
      },
    });
    expect(draft.selectedCoreValueIds).toEqual(["cooperation"]);
    expect(draft.coreValuesChipsSnapshot).toEqual([
      { id: "cooperation", label: "Cooperation", state: "selected" },
    ]);
    expect(draft.coreValueDetailsByChipId?.cooperation?.meaning).toBe("Picked");
  });

  it("does not let words left under an old id replace newer ones", () => {
    const draft = migrateLegacyCreateFlowState({
      selectedCoreValueIds: ["contribution"],
      coreValueDetailsByChipId: {
        "57": { meaning: "Before", signals: "" },
        contribution: { meaning: "After", signals: "" },
      },
    });
    expect(draft.coreValueDetailsByChipId).toEqual({
      contribution: { meaning: "After", signals: "" },
    });
  });

  it("keeps the value names of a published Rule while it is edited", () => {
    const next = migrateLegacyCreateFlowState({
      editingPublishedRuleId: "rule-1",
      selectedCoreValueIds: ["fair-pay"],
      coreValuesChipsSnapshot: [
        { id: "fair-pay", label: "Fair Remuneration", state: "selected" },
      ],
    });
    expect(next.coreValuesChipsSnapshot?.[0]?.label).toBe("Fair Remuneration");
  });
});
