import { afterEach, describe, expect, it, vi } from "vitest";
import type { CreateFlowState } from "../../app/(app)/create/types";
import { publishedRuleSaveIsEdit } from "../../lib/create/beginEditingPublishedRule";
import { stripCopiedRuleDocument } from "../../lib/create/copiedRuleDocument";
import { migrateSavedDeckIds } from "../../lib/create/idAliases";
import { keepStoredWordsInEarlierDraft } from "../../lib/create/keepStoredWordsInEarlierDraft";
import { mergeIntoAccountDraft } from "../../lib/create/mergeIntoAccountDraft";
import {
  commitMethodCard,
  deselectMethodCard,
  openMethodCardWorkingCopy,
  type MethodCardWorkingCopy,
} from "../../lib/create/methodCardWorkingCopy";
import {
  createFlowStateFromPublishedRule,
  createFlowStateOpenedWithTodaysWords,
} from "../../lib/create/publishedDocumentToCreateFlowState";
import { parsePublishedDocumentForCommunityRuleDisplay } from "../../lib/create/publishedDocumentToDisplaySections";
import { readStoredWords } from "../../lib/create/readStoredWords";
import type { MethodFacetGroupKey } from "../../lib/create/removeMethodCardFromFacetSelection";
import { createFlowStateSchema } from "../../lib/server/validation/createFlowSchemas";
import { finishedRule, type FinishedRule } from "../fixtures/olderFinishedRule";

type Deck = MethodFacetGroupKey;

const PART_KEYS: Record<Deck, string[]> = {
  communication: ["corePrinciple", "logisticsAdmin", "codeOfConduct"],
  membership: ["eligibility", "joiningProcess", "expectations"],
  decisionApproaches: [
    "corePrinciple",
    "stepByStepInstructions",
    "objectionsDeadlocks",
  ],
  conflictManagement: [
    "corePrinciple",
    "processProtocol",
    "restorationFallbacks",
  ],
};

/** An agreement as Rules held it before the decks were remade. */
function agreement(deck: Deck, id: string, label: string) {
  return {
    id,
    label,
    supportText: `${label} for ${deck}, in short.`,
    sections: {
      ...Object.fromEntries(
        PART_KEYS[deck].map((key) => [key, `${label}: our ${key}.`]),
      ),
      ...(deck === "decisionApproaches" || deck === "conflictManagement"
        ? {
            applicableScope: ["Daily operations"],
            selectedApplicableScope: ["Daily operations"],
          }
        : {}),
      ...(deck === "decisionApproaches" ? { consensusLevel: 60 } : {}),
    },
  };
}

function value(chipId: string, label: string) {
  return {
    chipId,
    label,
    meaning: `What ${label} means to us.`,
    signals: `When ${label} is missing.`,
  };
}

function addedPart(id: string) {
  return {
    [id]: [
      {
        kind: "text" as const,
        id: `part-${id}`,
        blockTitle: `More about ${id}`,
        placeholderText: `Our own words about ${id}.`,
      },
    ],
  };
}

function olderRule(
  picks: Partial<Record<Deck, [string, string][]>>,
  {
    values = [],
    partsOf = [],
  }: { values?: [string, string][]; partsOf?: string[] } = {},
): FinishedRule {
  return {
    id: "rule-1",
    title: "Fern Street Pantry",
    summary: "We share food on Fern Street.",
    document: {
      sections: [
        {
          categoryName: "Overview",
          entries: [
            { title: "Community", body: "We share food on Fern Street." },
          ],
        },
      ],
      methodSelections: Object.fromEntries(
        Object.entries(picks).map(([deck, rows]) => [
          deck,
          rows.map(([id, label]) => agreement(deck as Deck, id, label)),
        ]),
      ),
      ...(values.length > 0
        ? { coreValues: values.map(([id, label]) => value(id, label)) }
        : {}),
      ...(partsOf.length > 0
        ? {
            customMethodCardFieldBlocksById: Object.assign(
              {},
              ...partsOf.map(addedPart),
            ),
          }
        : {}),
    },
  };
}

const PLURALITY: [string, string] = [
  "first-past-the-post",
  "First past the post",
];
const MAJORITY: [string, string] = ["majority-rule", "Majority rule"];
const PLATFORMS: [string, string] = [
  "collaborative-platforms",
  "Collaborative platforms",
];
const LOOMIO: [string, string] = ["loomio", "Loomio"];

const open = (rule: FinishedRule) =>
  createFlowStateFromPublishedRule(rule) as CreateFlowState;

const printed = ({ document }: FinishedRule) =>
  parsePublishedDocumentForCommunityRuleDisplay(document);

const names = (rule: FinishedRule) =>
  printed(rule)
    .filter(({ categoryName }) => categoryName !== "Overview")
    .flatMap(({ entries }) => entries)
    .map(({ title }) => title);

function change(
  state: CreateFlowState,
  group: Deck,
  id: string,
  edit: Partial<MethodCardWorkingCopy>,
): CreateFlowState {
  const copy = openMethodCardWorkingCopy(state, group, id);
  return { ...state, ...commitMethodCard(state, { ...copy, ...edit }) };
}

function takeOut(state: CreateFlowState, group: Deck, id: string) {
  return { ...state, ...deselectMethodCard(state, group, id).patch };
}

/** As a new tab, another device or a login reads it. */
const storedDraft = (state: CreateFlowState) =>
  migrateSavedDeckIds(
    createFlowStateSchema.parse(
      JSON.parse(JSON.stringify(state)),
    ) as CreateFlowState,
  );

const twoBecameOne = olderRule(
  { decisionApproaches: [PLURALITY, MAJORITY] },
  { partsOf: [PLURALITY[0]] },
);
const movedOn = olderRule(
  { decisionApproaches: [PLATFORMS, MAJORITY] },
  { partsOf: [PLATFORMS[0]] },
);

const cases: [string, FinishedRule][] = [
  ["two decisions that became one", twoBecameOne],
  [
    "two that became one, neither under its name",
    olderRule({
      decisionApproaches: [
        ["holacracy", "Holacracy"],
        ["sociocracy", "Sociocracy"],
      ],
    }),
  ],
  [
    "three membership agreements that became one",
    olderRule({
      membership: [
        ["application-review", "Application review"],
        ["referral-system-with-screening", "Referral system with screening"],
        ["hybrid-approval-process", "Hybrid approval process"],
      ],
    }),
  ],
  [
    "a pair that has added parts on both",
    olderRule(
      {
        conflictManagement: [
          ["facilitated-negotiation", "Facilitated negotiation"],
          ["consensus-building", "Consensus building"],
        ],
      },
      { partsOf: ["facilitated-negotiation", "consensus-building"] },
    ),
  ],
  ["a decision that moved to another deck", movedOn],
  [
    "a decision that moved onto a card the Rule has",
    olderRule({ communication: [LOOMIO], decisionApproaches: [PLATFORMS] }),
  ],
  [
    "conflict agreements that moved to other decks",
    olderRule({
      conflictManagement: [
        ["lottery-sortition", "Lottery / sortition"],
        ["supermajority-vote", "Supermajority vote"],
      ],
    }),
  ],
  [
    "one old id in three decks",
    olderRule(
      {
        membership: [["lottery-sortition", "Lottery for places"]],
        decisionApproaches: [["lottery-sortition", "Sortition"]],
        conflictManagement: [["lottery-sortition", "Drawing lots"]],
      },
      { partsOf: ["lottery-sortition"] },
    ),
  ],
  [
    "values that became one, and one that was cut",
    olderRule(
      { decisionApproaches: [MAJORITY] },
      {
        values: [
          ["24", "Empowerment"],
          ["36", "Holocracy"],
          ["4", "Agency"],
          ["1", "Accessibility"],
        ],
        partsOf: ["4", "36"],
      },
    ),
  ],
  [
    "a value under its new id beside an older one",
    olderRule(
      {},
      {
        values: [
          ["16", "Cooperation"],
          ["cooperation", "Working together"],
        ],
      },
    ),
  ],
];

describe.each(cases)("a finished Rule with %s", (_name, rule) => {
  it("prints every word again after a save without a change, however often", () => {
    let saved = rule;
    for (let save = 0; save < 3; save++) {
      saved = finishedRule(open(saved));
      expect(printed(saved)).toEqual(printed(rule));
      expect(publishedRuleSaveIsEdit(rule, saved)).toBe(false);
    }
  });

  it("prints every word again from a saved draft", () => {
    const saved = finishedRule(storedDraft(open(rule)));
    expect(printed(saved)).toEqual(printed(rule));
  });

  it("prints every word again after a login joins two drafts", () => {
    const other: CreateFlowState = { communityContext: rule.summary! };
    for (const state of [
      mergeIntoAccountDraft(storedDraft(open(rule)), other),
      mergeIntoAccountDraft(other, storedDraft(open(rule))),
    ]) {
      expect(printed(finishedRule(state))).toEqual(printed(rule));
    }
  });

  it("prints every word again from a reader's copy", () => {
    const copy = {
      ...rule,
      document: stripCopiedRuleDocument(rule.document),
    } as FinishedRule;
    expect(printed(finishedRule(open(copy)))).toEqual(printed(copy));
  });

  it("prints every word again from a draft opened before this was kept", () => {
    const draft = migrateSavedDeckIds(
      createFlowStateOpenedWithTodaysWords(rule) as CreateFlowState,
    );
    const saved = finishedRule({
      ...draft,
      ...keepStoredWordsInEarlierDraft(draft, rule),
    });
    expect(printed(saved)).toEqual(printed(rule));
    expect(publishedRuleSaveIsEdit(rule, saved)).toBe(false);
  });
});

describe("the second of two agreements that became one", () => {
  const KEPT = "custom-first-past-the-post";

  it("is the community's own agreement, in its old place", () => {
    const state = open(twoBecameOne);
    expect(state.selectedDecisionApproachIds).toEqual([KEPT, "majority-rule"]);
    expect(state.customMethodCardMetaById?.[KEPT].label).toBe(
      "First past the post",
    );
    // Its added part is its own, not one more on the card that was kept.
    expect(Object.keys(state.customMethodCardFieldBlocksById!)).toEqual([KEPT]);
  });

  it("stays when the other one is changed, and when that one leaves", () => {
    const changed = finishedRule(
      change(open(twoBecameOne), "decisionApproaches", "majority-rule", {
        summary: "More than half.",
      }),
    );
    expect(names(changed)).toEqual(["First past the post", "Majority rule"]);
    const alone = finishedRule(
      takeOut(open(twoBecameOne), "decisionApproaches", "majority-rule"),
    );
    expect(names(alone)).toEqual(["First past the post"]);
    expect(names(finishedRule(open(alone)))).toEqual(["First past the post"]);
  });

  it("can be changed and taken out itself", () => {
    const opened = open(twoBecameOne);
    const changed = finishedRule(
      change(opened, "decisionApproaches", KEPT, { name: "Most votes win" }),
    );
    expect(names(changed)).toEqual(["Most votes win", "Majority rule"]);
    expect(JSON.stringify(printed(changed))).toContain(
      "First past the post: our stepByStepInstructions.",
    );
    const without = finishedRule(takeOut(opened, "decisionApproaches", KEPT));
    expect(names(without)).toEqual(["Majority rule"]);
    expect(names(finishedRule(open(without)))).toEqual(["Majority rule"]);
  });

  it("gets another id when a card of the community has that one", () => {
    const rule = olderRule({
      decisionApproaches: [MAJORITY, PLURALITY, [KEPT, "Our own vote"]],
    });
    const saved = finishedRule(open(rule));
    expect(new Set(open(rule).selectedDecisionApproachIds).size).toBe(3);
    expect(printed(saved)).toEqual(printed(rule));
  });
});

describe("one old agreement alone", () => {
  it("still opens as the card that took its place, with its stored words", () => {
    const rule = olderRule({ decisionApproaches: [PLURALITY] });
    const state = open(rule);
    expect(state.selectedDecisionApproachIds).toEqual(["majority-rule"]);
    expect(printed(finishedRule(state))).toEqual(printed(rule));
  });

  it("still becomes one card in a draft that was never finished", () => {
    const state = migrateSavedDeckIds({
      selectedDecisionApproachIds: [PLURALITY[0], MAJORITY[0], PLATFORMS[0]],
    });
    expect(state.selectedDecisionApproachIds).toEqual(["majority-rule"]);
    expect(state.selectedCommunicationMethodIds).toEqual(["loomio"]);
  });
});

describe("an Edit draft from before these agreements were kept", () => {
  const earlierDraft = (rule: FinishedRule) =>
    createFlowStateOpenedWithTodaysWords(rule) as CreateFlowState;
  const reopened = (draft: CreateFlowState, rule: FinishedRule) =>
    finishedRule({ ...draft, ...keepStoredWordsInEarlierDraft(draft, rule) });

  afterEach(() => vi.unstubAllGlobals());

  it("gets its missing agreement back once and not twice in a new tab", async () => {
    sessionStorage.clear();
    const fetched = vi.fn(async () =>
      Response.json({ rule: twoBecameOne, viewerIsOwner: true }),
    );
    vi.stubGlobal("fetch", fetched);
    let draft = storedDraft(earlierDraft(twoBecameOne));
    for (let tab = 0; tab < 3; tab++) {
      const read = await readStoredWords(() => draft);
      if (read.ok === false) throw new Error("The Rule was not read");
      draft = storedDraft({ ...read.draft, ...read.words });
      expect(names(finishedRule(draft))).toEqual([
        "First past the post",
        "Majority rule",
      ]);
      expect(printed(finishedRule(draft))).toEqual(printed(twoBecameOne));
    }
    expect(fetched).toHaveBeenCalledTimes(1);
  });

  it("gets it back beside an added part of what is not in the Rule", () => {
    const rule = {
      ...twoBecameOne,
      document: {
        ...twoBecameOne.document,
        customMethodCardFieldBlocksById: {
          ...addedPart(PLURALITY[0]),
          ...addedPart("custom-first-past-the-post"),
        },
      },
    };
    expect(printed(reopened(earlierDraft(rule), rule))).toEqual(
      printed(twoBecameOne),
    );
  });

  it("had lost them", () => {
    expect(names(finishedRule(earlierDraft(twoBecameOne)))).toEqual([
      "Majority rule",
    ]);
  });

  it("gets a dropped one back beside a change and a pick made in it", () => {
    const summary = "More than half.";
    const draft = change(
      change(
        earlierDraft(twoBecameOne),
        "decisionApproaches",
        "majority-rule",
        { summary },
      ),
      "decisionApproaches",
      "lazy-consensus",
      {},
    );
    const saved = reopened(draft, twoBecameOne);
    expect(names(saved)).toEqual([
      "First past the post",
      "Majority rule",
      "Lazy consensus",
    ]);
    expect(JSON.stringify(printed(saved))).toContain(summary);
  });

  it("leaves a moved one out when the person took it out", () => {
    const draft = takeOut(earlierDraft(movedOn), "communication", "loomio");
    expect(names(reopened(draft, movedOn))).toEqual(["Majority rule"]);
  });

  it("keeps a moved one both as it was agreed and as the person changed it", () => {
    const draft = change(earlierDraft(movedOn), "communication", "loomio", {
      name: "Our Loomio",
    });
    const saved = reopened(draft, movedOn);
    expect(names(saved).sort()).toEqual([
      "Collaborative platforms",
      "Majority rule",
      "Our Loomio",
    ]);
  });
});
