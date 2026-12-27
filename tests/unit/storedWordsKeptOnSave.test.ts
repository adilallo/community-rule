import { describe, expect, it } from "vitest";
import type { CreateFlowState } from "../../app/(app)/create/types";
import { publishedRuleSaveIsEdit } from "../../lib/create/beginEditingPublishedRule";
import { stripCopiedRuleDocument } from "../../lib/create/copiedRuleDocument";
import { decisionApproachPresetFor } from "../../lib/create/finalReviewChipPresets";
import { mergeIntoAccountDraft } from "../../lib/create/mergeIntoAccountDraft";
import {
  commitMethodCard,
  deselectMethodCard,
  draftMethodCardParts,
  openMethodCardWorkingCopy,
  putBackMethodCard,
  type MethodCardWorkingCopy,
} from "../../lib/create/methodCardWorkingCopy";
import { createFlowStateFromPublishedRule } from "../../lib/create/publishedDocumentToCreateFlowState";
import type { MethodFacetGroupKey } from "../../lib/create/removeMethodCardFromFacetSelection";
import { stripCustomRuleSelectionFields } from "../../lib/create/stripCustomRuleSelectionFields";
import { createFlowStateSchema } from "../../lib/server/validation/createFlowSchemas";
import {
  CHANGING,
  MAJORITY,
  RECORDS,
  STEPS_RECORD,
  changingSteps,
  finishedRule,
  olderFinishedRule,
  pantryDraft,
  withoutLibraryRecord,
  type FinishedRule,
} from "../fixtures/olderFinishedRule";

const older = olderFinishedRule();
const librarySteps = decisionApproachPresetFor(CHANGING).stepByStepInstructions;

function openForEditing(rule: FinishedRule): CreateFlowState {
  return createFlowStateFromPublishedRule(rule) as CreateFlowState;
}

function change(
  state: CreateFlowState,
  group: MethodFacetGroupKey,
  id: string,
  edit: (_copy: MethodCardWorkingCopy) => MethodCardWorkingCopy = (same) =>
    same,
): CreateFlowState {
  const copy = edit(openMethodCardWorkingCopy(state, group, id));
  return { ...state, ...commitMethodCard(state, copy) };
}

function takeOut(
  state: CreateFlowState,
  group: MethodFacetGroupKey,
  id: string,
) {
  const { patch, removed } = deselectMethodCard(state, group, id);
  return { state: { ...state, ...patch }, removed: removed! };
}

describe("a Rule finished before its steps were settled", () => {
  it("holds the library's whole text and no record of it", () => {
    expect(changingSteps(older)).toBe(librarySteps);
    expect(older.document).not.toHaveProperty(STEPS_RECORD);
  });

  it("is stored as it was after a save without a change, however often", () => {
    let rule = older;
    for (let save = 0; save < 3; save++) {
      rule = finishedRule(openForEditing(rule));
      expect(rule).toEqual(older);
    }
    expect(publishedRuleSaveIsEdit(older, rule)).toBe(false);
  });

  it("is stored as it was in a copy its owner saves without a change", () => {
    const copy = {
      ...older,
      document: stripCopiedRuleDocument(older.document),
    } as FinishedRule;
    const saved = finishedRule(openForEditing(copy));
    expect(saved.document.methodSelections).toEqual(
      older.document.methodSelections,
    );
    expect(saved.document.sections).toEqual(older.document.sections);
    expect(publishedRuleSaveIsEdit(copy, saved)).toBe(false);
  });

  const expectKept = (state: CreateFlowState) => {
    const rule = finishedRule(state);
    expect(changingSteps(rule)).toBe(librarySteps);
    expect((rule.document[STEPS_RECORD] as string[]) ?? []).not.toContain(
      CHANGING,
    );
    // The next Edit has to come to the same.
    expect(changingSteps(finishedRule(openForEditing(rule)))).toBe(
      librarySteps,
    );
  };
  const expectSettled = (state: CreateFlowState) => {
    const rule = finishedRule(state);
    expect(changingSteps(rule)).not.toBe(librarySteps);
    expect(changingSteps(rule)).not.toContain("If our Rule");
    expect(rule.document[STEPS_RECORD]).toContain(CHANGING);
  };

  it("keeps its words when another agreement is changed", () => {
    const state = change(
      openForEditing(older),
      "communication",
      RECORDS,
      (copy) => ({ ...copy, summary: "Our binder." }),
    );
    expectKept(state);
  });

  it("keeps its words when the agreement they ask about leaves", () => {
    expectKept(
      takeOut(openForEditing(older), "decisionApproaches", MAJORITY).state,
    );
  });

  it("keeps its words when it is opened and closed without a change", () => {
    expectKept(change(openForEditing(older), "decisionApproaches", CHANGING));
  });

  it("keeps its words through a saved draft and a new tab", () => {
    const draft = createFlowStateSchema.parse(
      JSON.parse(JSON.stringify(openForEditing(older))),
    ) as CreateFlowState;
    expectKept(draft);
  });

  it.each([
    ["the account", true],
    ["the page", false],
  ])("keeps its words when a login adds a draft to %s", (_name, inAccount) => {
    const opened = openForEditing(older);
    const rest: CreateFlowState = { communityContext: "We share food." };
    expectKept(
      inAccount
        ? mergeIntoAccountDraft(opened, rest)
        : mergeIntoAccountDraft(rest, opened),
    );
  });

  it("settles once it was changed, also when a login brings an older draft", () => {
    const opened = openForEditing(older);
    const changed = change(opened, "decisionApproaches", CHANGING, (copy) => ({
      ...copy,
      summary: "In our own words.",
    }));
    expectSettled(changed);
    expectSettled(mergeIntoAccountDraft(opened, changed));
  });

  it("settles when it is taken out and added again", () => {
    const { state } = takeOut(
      openForEditing(older),
      "decisionApproaches",
      CHANGING,
    );
    expectSettled(
      change(state, "decisionApproaches", CHANGING, draftMethodCardParts),
    );
  });

  it("keeps its words when taking it out is undone", () => {
    const { state, removed } = takeOut(
      openForEditing(older),
      "decisionApproaches",
      CHANGING,
    );
    expectKept({ ...state, ...putBackMethodCard(state, removed) });
  });

  it("settles in a new Rule that follows in the same draft", () => {
    const cleared = stripCustomRuleSelectionFields(openForEditing(older));
    expectSettled({ ...cleared, ...pantryDraft() });
  });
});

describe("a Rule that has the record", () => {
  it("still settles again on every save", () => {
    const rule = finishedRule(pantryDraft());
    const opened = openForEditing(rule);
    expect(opened.cardsKeepingStoredWords).toEqual({});
    expect(finishedRule(opened)).toEqual(rule);

    const alone = finishedRule(
      takeOut(opened, "decisionApproaches", MAJORITY).state,
    );
    expect(changingSteps(alone)).not.toBe(changingSteps(rule));
    expect(changingSteps(alone)).not.toContain("If our Rule");
  });

  it("takes the place of an older Rule's mark when it is opened over it", () => {
    const state = {
      ...openForEditing(older),
      ...openForEditing(finishedRule(pantryDraft())),
    };
    expect(finishedRule(state).document).toHaveProperty(STEPS_RECORD);
  });

  it("keeps its settled words in a reader's copy, which has no record", () => {
    const rule = finishedRule(pantryDraft());
    const copy = withoutLibraryRecord(rule);
    expect(finishedRule(openForEditing(copy))).toEqual(copy);
  });
});
