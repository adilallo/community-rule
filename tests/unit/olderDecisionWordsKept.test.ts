import { describe, expect, it } from "vitest";
import type { CreateFlowState } from "../../app/(app)/create/types";
import { publishedRuleSaveIsEdit } from "../../lib/create/beginEditingPublishedRule";
import { stripCopiedRuleDocument } from "../../lib/create/copiedRuleDocument";
import { EARLIER_CHANGING_THIS_RULE_STEPS } from "../../lib/create/earlierChangingThisRuleSteps";
import { conflictManagementPresetFor } from "../../lib/create/finalReviewChipPresets";
import { migrateSavedDeckIds } from "../../lib/create/idAliases";
import { keepStoredWordsInEarlierDraft } from "../../lib/create/keepStoredWordsInEarlierDraft";
import {
  commitMethodCard,
  deselectMethodCard,
  draftMethodCardParts,
  openMethodCardWorkingCopy,
  putBackMethodCard,
  type MethodCardWorkingCopy,
} from "../../lib/create/methodCardWorkingCopy";
import {
  createFlowStateFromPublishedRule,
  createFlowStateOpenedWithTodaysWords,
} from "../../lib/create/publishedDocumentToCreateFlowState";
import { parsePublishedDocumentForCommunityRuleDisplay } from "../../lib/create/publishedDocumentToDisplaySections";
import type { MethodFacetGroupKey } from "../../lib/create/removeMethodCardFromFacetSelection";
import { createFlowStateSchema } from "../../lib/server/validation/createFlowSchemas";
import {
  CHANGING,
  LAZY,
  MODIFIED,
  OLDER_LEVEL_LINES,
  OPEN,
  RECORDS,
  SPEEDS,
  changingSteps,
  decisionsDraft,
  finishedRule,
  olderDecisionsRule,
  olderFinishedRule,
  pantryDraft,
  ruleBeforePlainWords,
  type FinishedRule,
} from "../fixtures/olderFinishedRule";

const LADDER = "conflict-ladder";

const TODAY_LINES = {
  "Lazy consensus": "Every active member. Saying nothing counts as consent.",
  "Modified consensus": "Three quarters of the active members who vote",
};
const todaysSteps = changingSteps(finishedRule(decisionsDraft()));
/** Newest first: the words before today's, and the ones before those. */
const GENERATIONS = [
  ["a share in numbers", olderDecisionsRule(0)],
  ["our supermajority share", olderDecisionsRule(1)],
] as const;

const printed = ({ document }: FinishedRule) =>
  parsePublishedDocumentForCommunityRuleDisplay(document);

function levelLine(rule: FinishedRule, title: string) {
  return printed(rule)
    .flatMap(({ entries }) => entries)
    .find((entry) => entry.title === title)
    ?.blocks?.find(({ label }) => label === "Consensus level")?.body;
}

function decisionNames(rule: FinishedRule) {
  const { decisionApproaches } = rule.document.methodSelections as {
    decisionApproaches: { label: string }[];
  };
  return decisionApproaches.map(({ label }) => label);
}

function open(rule: FinishedRule): CreateFlowState {
  return createFlowStateFromPublishedRule(rule) as CreateFlowState;
}

function change(
  state: CreateFlowState,
  group: MethodFacetGroupKey,
  id: string,
  edit: Partial<MethodCardWorkingCopy> = {},
): CreateFlowState {
  const copy = openMethodCardWorkingCopy(state, group, id);
  return { ...state, ...commitMethodCard(state, { ...copy, ...edit }) };
}

function expectKept(rule: FinishedRule, older: FinishedRule) {
  for (const [title, line] of Object.entries(OLDER_LEVEL_LINES)) {
    expect(levelLine(rule, title)).toBe(line);
  }
  expect(changingSteps(rule)).toBe(changingSteps(older));
  expect(decisionNames(rule)).toContain("Decision speeds");
}

/** The card's new id is the one thing a save may change. */
function withNewId(rule: FinishedRule): FinishedRule {
  return JSON.parse(
    JSON.stringify(rule).replaceAll('"decision-speeds"', `"${SPEEDS}"`),
  ) as FinishedRule;
}

describe.each(GENERATIONS)("a Rule finished with %s", (_name, older) => {
  it("prints the older words", () => {
    expect(changingSteps(older)).not.toBe(todaysSteps);
    expectKept(older, older);
  });

  it("is stored as it was after a save without a change, however often", () => {
    let rule = older;
    for (let save = 0; save < 3; save++) {
      rule = finishedRule(open(rule));
      expect(rule).toEqual(withNewId(older));
      expect(printed(rule)).toEqual(printed(older));
      expect(publishedRuleSaveIsEdit(older, rule)).toBe(false);
    }
  });

  it("is stored as it was in a copy its owner saves without a change", () => {
    const copy = {
      ...older,
      document: stripCopiedRuleDocument(older.document),
    } as FinishedRule;
    const saved = finishedRule(open(copy));
    expect(printed(saved)).toEqual(printed(older));
    expect(publishedRuleSaveIsEdit(copy, saved)).toBe(false);
  });

  it("keeps its words when another agreement is changed", () => {
    const state = change(open(older), "communication", RECORDS, {
      summary: "Our binder.",
    });
    expectKept(finishedRule(state), older);
  });

  it("keeps its words through opened cards, a saved draft and a new tab", () => {
    let state = open(older);
    for (const id of [LAZY, MODIFIED, SPEEDS, CHANGING]) {
      state = change(state, "decisionApproaches", id);
    }
    state = createFlowStateSchema.parse(
      JSON.parse(JSON.stringify(state)),
    ) as CreateFlowState;
    expect(finishedRule(state)).toEqual(withNewId(older));
  });

  it("keeps its words when a method leaves and is put back", () => {
    let state = open(older);
    for (const id of [LAZY, MODIFIED, SPEEDS, CHANGING]) {
      const { patch, removed } = deselectMethodCard(
        state,
        "decisionApproaches",
        id,
      );
      const without = { ...state, ...patch };
      state = { ...without, ...putBackMethodCard(without, removed!) };
    }
    expect(finishedRule(state)).toEqual(withNewId(older));
  });

  it.each([
    ["Lazy consensus", LAZY],
    ["Modified consensus", MODIFIED],
  ] as const)("prints today's line once %s is changed", (title, id) => {
    const rule = finishedRule(
      change(open(older), "decisionApproaches", id, { summary: "Our way." }),
    );
    expect(levelLine(rule, title)).toBe(TODAY_LINES[title]);
    const other =
      title === "Lazy consensus" ? "Modified consensus" : "Lazy consensus";
    expect(levelLine(rule, other)).toBe(OLDER_LEVEL_LINES[other]);
    expect(finishedRule(open(rule))).toEqual(rule);
  });

  it("prints today's words of an agreement that is added again", () => {
    let state = open(older);
    for (const id of [LAZY, MODIFIED, SPEEDS, CHANGING]) {
      const { patch } = deselectMethodCard(state, "decisionApproaches", id);
      state = { ...state, ...patch };
      const copy = draftMethodCardParts(
        openMethodCardWorkingCopy(state, "decisionApproaches", id),
      );
      state = { ...state, ...commitMethodCard(state, copy) };
    }
    const rule = finishedRule(state);
    for (const [title, line] of Object.entries(TODAY_LINES)) {
      expect(levelLine(rule, title)).toBe(line);
    }
    expect(changingSteps(rule)).toBe(todaysSteps);
    expect(decisionNames(rule)).toContain("When to ask the group");
  });

  it("keeps the older lines when it is stored only as text", () => {
    const text = {
      ...older,
      document: { sections: printed(older) },
    } as FinishedRule;
    const saved = finishedRule(open(text));
    expectKept(saved, older);
    expect(finishedRule(open(saved))).toEqual(saved);
  });
});

describe("a new Rule with the same agreements", () => {
  it("prints today's words, and still does after an edit", () => {
    const rule = finishedRule(decisionsDraft());
    for (const [title, line] of Object.entries(TODAY_LINES)) {
      expect(levelLine(rule, title)).toBe(line);
    }
    expect(changingSteps(rule)).toBe(todaysSteps);
    expect(finishedRule(open(rule))).toEqual(rule);
  });

  it("opens a draft that names Decision speeds under its new name", () => {
    const state = migrateSavedDeckIds({
      title: "Fern Street Pantry",
      selectedDecisionApproachIds: ["decision-speeds"],
    });
    expect(state.selectedDecisionApproachIds).toEqual([SPEEDS]);
    expect(decisionNames(finishedRule(state))).toEqual([
      "When to ask the group",
    ]);
  });
});

describe.each(GENERATIONS)(
  "a draft opened on Edit before stored words were kept, with %s",
  (_name, older) => {
    const earlierDraft = (rule: FinishedRule) =>
      createFlowStateOpenedWithTodaysWords(rule) as CreateFlowState;
    const reopened = (draft: CreateFlowState, rule: FinishedRule) => ({
      ...draft,
      ...keepStoredWordsInEarlierDraft(draft, rule),
    });

    it.each([
      ["the whole steps of Changing this Rule", olderFinishedRule()],
      ["older decision words", older],
    ])("held today's words, and gets the Rule's back: %s", (_name, rule) => {
      const draft = earlierDraft(rule);
      expect(draft).not.toHaveProperty("cardsKeepingStoredWords");
      expect(printed(finishedRule(draft))).not.toEqual(printed(rule));

      const saved = finishedRule(reopened(draft, rule));
      expect(saved).toEqual(withNewId(rule));
      expect(publishedRuleSaveIsEdit(rule, saved)).toBe(false);
    });

    const withSteps = (state: CreateFlowState, steps: string) => ({
      ...state,
      decisionApproachDetailsById: {
        ...state.decisionApproachDetailsById,
        [CHANGING]: {
          ...state.decisionApproachDetailsById![CHANGING],
          stepByStepInstructions: steps,
        },
      },
    });

    it.each(EARLIER_CHANGING_THIS_RULE_STEPS)(
      "held the library's words of that day, and gets the Rule's back: %#",
      ({ library }) => {
        const draft = withSteps(earlierDraft(older), library);
        const saved = finishedRule(reopened(draft, older));
        expect(saved).toEqual(withNewId(older));
        expect(publishedRuleSaveIsEdit(older, saved)).toBe(false);
      },
    );

    it("keeps steps with one changed word", () => {
      const { library } = EARLIER_CHANGING_THIS_RULE_STEPS[0];
      const steps = library.replace("15 days", "20 days");
      const draft = withSteps(earlierDraft(older), steps);
      const saved = finishedRule(reopened(draft, older));
      expect(changingSteps(saved)).toBe(steps);
    });

    it("keeps what was changed in it, and the stored words of the rest", () => {
      const summary = "We wait three days.";
      const draft = {
        ...change(earlierDraft(older), "decisionApproaches", LAZY, { summary }),
        title: "Elm Street Pantry",
      };
      const saved = finishedRule(reopened(draft, older));
      expect(saved.title).toBe("Elm Street Pantry");
      expect(JSON.stringify(printed(saved))).toContain(summary);
      expect(levelLine(saved, "Lazy consensus")).toBe(
        TODAY_LINES["Lazy consensus"],
      );
      expect(levelLine(saved, "Modified consensus")).toBe(
        OLDER_LEVEL_LINES["Modified consensus"],
      );
      expect(changingSteps(saved)).toBe(changingSteps(older));
      expect(decisionNames(saved)).toContain("Decision speeds");
    });

    it("keeps a new name given to an agreement", () => {
      const draft = change(earlierDraft(older), "decisionApproaches", SPEEDS, {
        name: "How fast we go",
      });
      expect(decisionNames(finishedRule(reopened(draft, older)))).toContain(
        "How fast we go",
      );
    });

    it("does not bring back an agreement that was taken out", () => {
      const opened = earlierDraft(older);
      const { patch } = deselectMethodCard(opened, "decisionApproaches", LAZY);
      const { patch: more } = deselectMethodCard(
        { ...opened, ...patch },
        "membership",
        OPEN,
      );
      const saved = finishedRule(
        reopened({ ...opened, ...patch, ...more }, older),
      );
      const names = printed(saved)
        .flatMap(({ entries }) => entries)
        .map(({ title }) => title);
      expect(names).not.toContain("Lazy consensus");
      expect(names).not.toContain("Open admission");
      expect(names).toContain("Decision speeds");
    });

    it("is recognized only once", () => {
      const state = reopened(earlierDraft(older), older);
      expect(state.cardsKeepingStoredWords).toEqual({ [CHANGING]: true });
    });
  },
);

describe("a Rule finished on the day before the library's plain words", () => {
  const everything: CreateFlowState = {
    ...pantryDraft(),
    ...decisionsDraft(),
    selectedConflictManagementIds: [LADDER],
    conflictManagementDetailsById: {
      [LADDER]: conflictManagementPresetFor(LADDER),
    },
  };
  const older = ruleBeforePlainWords(everything);

  it("holds other words than today's in every part of the library", () => {
    expect(JSON.stringify(older)).toMatch(/It pulls against|It breaks when/);
    expect(JSON.stringify(finishedRule(everything))).not.toMatch(
      /It pulls against|It breaks when/,
    );
  });

  it("is stored as it was after a save without a change", () => {
    const saved = finishedRule(open(older));
    expect(saved.document.methodSelections).toEqual(
      older.document.methodSelections,
    );
    expect(publishedRuleSaveIsEdit(older, saved)).toBe(false);
  });

  it("gets its words back once in an Edit opened before they were kept", () => {
    const draft = createFlowStateOpenedWithTodaysWords(
      older,
    ) as CreateFlowState;
    const once = { ...draft, ...keepStoredWordsInEarlierDraft(draft, older) };
    const saved = finishedRule(once);
    expect(saved.document.methodSelections).toEqual(
      older.document.methodSelections,
    );
    expect(finishedRule(open(saved))).toEqual(saved);
  });
});
