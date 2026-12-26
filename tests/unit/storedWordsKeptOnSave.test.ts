import { describe, expect, it } from "vitest";
import type { CreateFlowState } from "../../app/(app)/create/types";
import { publishedRuleSaveIsEdit } from "../../lib/create/beginEditingPublishedRule";
import { stripCopiedRuleDocument } from "../../lib/create/copiedRuleDocument";
import {
  decisionApproachPresetFor,
  membershipPresetFor,
} from "../../lib/create/finalReviewChipPresets";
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
  LEVELS,
  MAJORITY,
  OPEN,
  RECORDS,
  SENTENCES_RECORD,
  STEPS_RECORD,
  changingSteps,
  finishedRule,
  olderFinishedRule,
  pantryDraft,
  whoCanJoin,
  withoutLibraryRecord,
  type FinishedRule,
} from "../fixtures/olderFinishedRule";

const older = olderFinishedRule();
const openSentences = membershipPresetFor(OPEN).eligibility;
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

const cards = [
  {
    name: "a membership agreement",
    group: "membership",
    id: OPEN,
    printed: whoCanJoin,
    stored: openSentences,
    record: SENTENCES_RECORD,
  },
  {
    name: "the steps of Changing this Rule",
    group: "decisionApproaches",
    id: CHANGING,
    printed: changingSteps,
    stored: librarySteps,
    record: STEPS_RECORD,
  },
] as const;

describe("a Rule finished before open sentences were settled", () => {
  it("holds the library's whole text and no record of it", () => {
    for (const { printed, stored, record } of cards) {
      expect(printed(older)).toBe(stored);
      expect(older.document).not.toHaveProperty(record);
    }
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

  describe.each(cards)("$name", ({ group, id, printed, stored, record }) => {
    const expectKept = (state: CreateFlowState) => {
      const rule = finishedRule(state);
      expect(printed(rule)).toBe(stored);
      expect((rule.document[record] as string[]) ?? []).not.toContain(id);
      // The next Edit has to come to the same.
      expect(printed(finishedRule(openForEditing(rule)))).toBe(stored);
    };
    const expectSettled = (state: CreateFlowState) => {
      const rule = finishedRule(state);
      expect(printed(rule)).not.toBe(stored);
      expect(printed(rule)).not.toContain("If our Rule");
      expect(rule.document[record]).toContain(id);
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
      const other = group === "membership" ? LEVELS : MAJORITY;
      expectKept(takeOut(openForEditing(older), group, other).state);
    });

    it("keeps its words when it is opened and closed without a change", () => {
      expectKept(change(openForEditing(older), group, id));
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
    ])(
      "keeps its words when a login adds a draft to %s",
      (_name, inAccount) => {
        const opened = openForEditing(older);
        const rest: CreateFlowState = { communityContext: "We share food." };
        expectKept(
          inAccount
            ? mergeIntoAccountDraft(opened, rest)
            : mergeIntoAccountDraft(rest, opened),
        );
      },
    );

    it("settles once it was changed, also when a login brings an older draft", () => {
      const opened = openForEditing(older);
      const changed = change(opened, group, id, (copy) => ({
        ...copy,
        summary: "In our own words.",
      }));
      expectSettled(changed);
      expectSettled(mergeIntoAccountDraft(opened, changed));
    });

    it("settles when it is taken out and added again", () => {
      const { state } = takeOut(openForEditing(older), group, id);
      expectSettled(change(state, group, id, draftMethodCardParts));
    });

    it("keeps its words when taking it out is undone", () => {
      const { state, removed } = takeOut(openForEditing(older), group, id);
      expectKept({ ...state, ...putBackMethodCard(state, removed) });
    });

    it("settles in a new Rule that follows in the same draft", () => {
      const cleared = stripCustomRuleSelectionFields(openForEditing(older));
      expectSettled({ ...cleared, ...pantryDraft() });
    });
  });

  it("settles only the agreement that was changed", () => {
    const rule = finishedRule(
      change(openForEditing(older), "membership", OPEN, (copy) => ({
        ...copy,
        summary: "Anyone.",
      })),
    );
    expect(whoCanJoin(rule)).not.toBe(openSentences);
    expect(changingSteps(rule)).toBe(librarySteps);
    expect(rule.document[SENTENCES_RECORD]).toEqual([OPEN]);
    expect(rule.document).not.toHaveProperty(STEPS_RECORD);
  });
});

describe("a Rule that has the record", () => {
  it("still settles again on every save", () => {
    const rule = finishedRule(pantryDraft());
    const opened = openForEditing(rule);
    expect(opened.cardsKeepingStoredWords).toBeUndefined();
    expect(finishedRule(opened)).toEqual(rule);

    const alone = finishedRule(takeOut(opened, "membership", LEVELS).state);
    expect(whoCanJoin(alone)).not.toBe(whoCanJoin(rule));
    expect(whoCanJoin(alone)).not.toContain("If our Rule");
  });

  it("takes the place of an older Rule's mark when it is opened over it", () => {
    const state = {
      ...openForEditing(older),
      ...openForEditing(finishedRule(pantryDraft())),
    };
    expect(finishedRule(state).document).toHaveProperty(SENTENCES_RECORD);
  });

  it("keeps its settled words in a reader's copy, which has no record", () => {
    const rule = finishedRule(pantryDraft());
    const copy = withoutLibraryRecord(rule);
    expect(finishedRule(openForEditing(copy))).toEqual(copy);
  });
});
