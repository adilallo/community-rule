import { describe, expect, it } from "vitest";
import type { CreateFlowState } from "../../app/(app)/create/types";
import {
  createFlowStateForEditingPublishedRule,
  createFlowStateMatchesPublishedRule,
  publishedRuleSaveIsEdit,
  publishedRuleWasMadeFrom,
} from "../../lib/create/beginEditingPublishedRule";
import { buildPublishPayload } from "../../lib/create/buildPublishPayload";
import {
  addCoreValueToDraft,
  deselectCoreValueInDraft,
  keepCoreValueInDraft,
  putBackCoreValueInDraft,
} from "../../lib/create/coreValueChipFacet";
import {
  commitMethodCard,
  deselectMethodCard,
  differsFromLibraryCard,
  openMethodCardWorkingCopy,
  putBackMethodCard,
} from "../../lib/create/methodCardWorkingCopy";
import { CUSTOM_RULE_FACET_BY_GROUP } from "../../lib/create/customRuleFacets";
import {
  communicationPresetFor,
  conflictManagementPresetFor,
  decisionApproachPresetFor,
  membershipPresetFor,
} from "../../lib/create/finalReviewChipPresets";
import { stripCopiedRuleDocument } from "../../lib/create/copiedRuleDocument";
import type { DeckId } from "../../lib/create/deckTypes";
import {
  resolveCoreValueId,
  resolveMethodId,
} from "../../lib/create/idAliases";
import type { StoredLastPublishedRule } from "../../lib/create/lastPublishedRule";
import { migrateLegacyCreateFlowState } from "../../lib/create/migrateLegacyCreateFlowState";
import { normalizePublishedDocumentForEdit } from "../../lib/create/normalizePublishedDocumentForEdit";
import { parsePublishedDocumentForCommunityRuleDisplay } from "../../lib/create/publishedDocumentToDisplaySections";
import { keepStoredTypeAndPlace } from "../../lib/create/publishedRuleAnalytics";
import { withoutExtraSections } from "../../lib/create/withoutExtraSections";
import idAliases from "../../data/create/customRule/_idAliases.json";
import useCases from "../../messages/en/pages/useCasesCompletedRules.json";
import communication from "../../messages/en/create/customRule/communication.json";
import conflictManagement from "../../messages/en/create/customRule/conflictManagement.json";
import coreValues from "../../messages/en/create/customRule/coreValues.json";
import decisionApproaches from "../../messages/en/create/customRule/decisionApproaches.json";
import membership from "../../messages/en/create/customRule/membership.json";
import earlier from "../fixtures/earlierLibraryWords.json";

type Rule = {
  title: string;
  summary: string | null;
  document: Record<string, unknown>;
};

/** What the database hands back: no `undefined`, and its own key order. */
function throughDatabase<T>(value: T): T {
  const reversed = (node: unknown): unknown => {
    if (Array.isArray(node)) return node.map(reversed);
    if (!node || typeof node !== "object") return node;
    return Object.fromEntries(
      Object.entries(node)
        .reverse()
        .map(([key, child]) => [key, reversed(child)]),
    );
  };
  return reversed(JSON.parse(JSON.stringify(value))) as T;
}

/** Opens a stored Rule in the edit flow, changes it, and saves. */
function save(
  stored: Rule,
  change: (_state: CreateFlowState) => Partial<CreateFlowState> = () => ({}),
): Rule {
  const state = createFlowStateForEditingPublishedRule({ id: "r1", ...stored });
  const payload = buildPublishPayload({ ...state, ...change(state) });
  if (payload.ok === false) throw new Error(payload.error);
  const { title, summary = null, document } = payload;
  return throughDatabase({
    title,
    summary,
    document: keepStoredTypeAndPlace(document, stored.document),
  });
}

function finished(state: CreateFlowState): Rule {
  const payload = buildPublishPayload(state);
  if (payload.ok === false) throw new Error(payload.error);
  const { title, summary = null, document } = payload;
  return throughDatabase({ title, summary, document });
}

const ownState = {
  title: "Fern Street Pantry",
  communityContext: "We share food.",
  communityLocation: "Boulder, CO",
  selectedOrganizationTypeIds: ["mutualAid"],
  communityAvatarUrl: "/api/uploads/550e8400-e29b-41d4-a716-446655440000",
  selectedCoreValueIds: ["ecology"],
  coreValuesChipsSnapshot: [
    { id: "ecology", label: "Ecology", state: "selected" },
  ],
  coreValueDetailsByChipId: {
    ecology: { meaning: "We waste less.", signals: "" },
  },
  selectedCommunicationMethodIds: ["signal", "shed-board"],
  selectedDecisionApproachIds: ["consensus-decision-making"],
  customMethodCardMetaById: {
    "shed-board": { label: "Shed board", supportText: "By the door" },
  },
  customMethodCardFieldBlocksById: {
    "shed-board": [
      { kind: "text", id: "b1", blockTitle: "Where", placeholderText: "Shed" },
    ],
  },
} as CreateFlowState;
const own = finished(ownState);

/** A DAO's Rule from when Weighted voting printed its share of members and was marked for DAOs. */
const olderDao = (() => {
  const { title, summary, document } = finished({
    ...ownState,
    selectedOrganizationTypeIds: ["dao"],
    selectedDecisionApproachIds: ["weighted-voting"],
    decisionApproachDetailsById: {
      "weighted-voting": decisionApproachPresetFor("weighted-voting"),
    },
    sections: [
      {
        categoryName: "Communication",
        entries: [{ title: "Signal", body: "" }],
      },
      {
        categoryName: "Decision-making",
        entries: [{ title: "Weighted voting", body: "" }],
      },
    ],
  });
  const today = '"More than half of the weight cast"';
  const stored = JSON.stringify(document);
  if (!stored.includes(today)) throw new Error("no printed level");
  return {
    title,
    summary,
    document: JSON.parse(
      stored.replaceAll(
        today,
        '"More than half of the active members who vote"',
      ),
    ) as Record<string, unknown>,
  };
})();

const supermajority = decisionApproaches.methods.find(
  ({ id }) => id === "supermajority-rule",
)!;

/** A draft saved with library words that have changed since, all untouched. */
const earlierDraft = {
  title: "Fern Street Pantry",
  communityContext: "We share food.",
  selectedCoreValueIds: ["accessibility", "accountability"],
  coreValuesChipsSnapshot: [
    { id: "accessibility", label: "Accessibility", state: "selected" },
    { id: "accountability", label: "Accountability", state: "selected" },
  ],
  coreValueDetailsByChipId: {
    accessibility: {
      meaning: earlier.valueMeanings.accessibility,
      signals: "",
    },
    accountability: {
      meaning: earlier.valueMeanings.accountability,
      signals: "",
    },
  },
  selectedCommunicationMethodIds: ["signal"],
  selectedDecisionApproachIds: [supermajority.id],
  decisionApproachDetailsById: {
    [supermajority.id]: {
      ...decisionApproachPresetFor(supermajority.id),
      corePrinciple: earlier.supermajorityCorePrinciple,
    },
  },
} as unknown as CreateFlowState;
const earlierRule = finished(earlierDraft);

const sectionsOf = <T extends { id: string; sections: object }>(
  methods: readonly T[],
  id: string,
): T["sections"] => methods.find((method) => method.id === id)!.sections;

/** The same for agreements, one of them renamed, with the value Fair pay. */
const earlierAgreementsDraft = (fairPayMeaning: string) =>
  ({
    title: "Fern Street Pantry",
    communityContext: "We share food.",
    selectedCoreValueIds: ["fair-pay"],
    coreValuesChipsSnapshot: [
      { id: "fair-pay", label: "Fair pay", state: "selected" },
    ],
    coreValueDetailsByChipId: {
      "fair-pay": { meaning: fairPayMeaning, signals: "" },
    },
    selectedCommunicationMethodIds: ["signal"],
    selectedMembershipMethodIds: ["ending-a-membership"],
    selectedDecisionApproachIds: [
      "emergency-decisions",
      "petition-and-referendum",
    ],
    selectedConflictManagementIds: ["safety-lead"],
    customMethodCardMetaById: {
      "ending-a-membership": {
        label: "Goodbyes",
        supportText: earlier.endingAMembershipSummary,
      },
    },
    membershipMethodDetailsById: {
      "ending-a-membership": sectionsOf(
        membership.methods,
        "ending-a-membership",
      ),
    },
    decisionApproachDetailsById: {
      "emergency-decisions": {
        ...sectionsOf(decisionApproaches.methods, "emergency-decisions"),
        applicableScope: earlier.emergencyScopes,
        selectedApplicableScope: earlier.emergencyScopes,
      },
      "petition-and-referendum": {
        ...decisionApproachPresetFor("petition-and-referendum"),
        stepByStepInstructions: earlier.petitionSteps,
      },
    },
    conflictManagementDetailsById: {
      "safety-lead": {
        ...conflictManagementPresetFor("safety-lead"),
        corePrinciple: earlier.safetyLeadCorePrinciple,
      },
    },
  }) as unknown as CreateFlowState;
const earlierAgreementsRules = earlier.fairPayMeanings.map((meaning) =>
  finished(earlierAgreementsDraft(meaning)),
);

/** Agreements as they stood before the library changed their words. */
function withEarlierWords(
  library: Partial<
    Record<
      | "communication"
      | "conflictManagement"
      | "decisionApproaches"
      | "membership",
      Record<string, object>
    >
  >,
) {
  const {
    communication: channels,
    conflictManagement: conflicts,
    decisionApproaches: decisions = {},
    membership: members = {},
  } = library;
  const cards = Object.entries(library).flatMap(([group, byId]) =>
    Object.entries(byId).map(([id, words]) => ({
      group: group as keyof typeof library,
      id,
      words: words as Record<string, string>,
    })),
  );
  const withWords = (
    byId: Record<string, object>,
    presetFor: (_id: string) => object,
  ) =>
    Object.fromEntries(
      Object.entries(byId).map(([id, words]) => [
        id,
        { ...presetFor(id), ...words },
      ]),
    );
  // As the step stores an agreement that was added.
  const withScopesTicked = (preset: { applicableScope: string[] }) => ({
    ...preset,
    selectedApplicableScope: preset.applicableScope,
  });
  const draft = {
    ...ownState,
    ...(channels && {
      selectedCommunicationMethodIds: Object.keys(channels),
      communicationMethodDetailsById: withWords(
        channels,
        communicationPresetFor,
      ),
    }),
    selectedDecisionApproachIds: Object.keys(decisions),
    decisionApproachDetailsById: withWords(decisions, (id) =>
      withScopesTicked(decisionApproachPresetFor(id)),
    ),
    selectedMembershipMethodIds: Object.keys(members),
    membershipMethodDetailsById: withWords(members, membershipPresetFor),
    ...(conflicts && {
      selectedConflictManagementIds: Object.keys(conflicts),
      conflictManagementDetailsById: withWords(conflicts, (id) =>
        withScopesTicked(conflictManagementPresetFor(id)),
      ),
    }),
  } as CreateFlowState;
  /** Opens those agreements in the dialog and saves each with nothing changed. */
  const saveEachCard = (state: CreateFlowState) =>
    cards.reduce<CreateFlowState>(
      (now, { group, id }) => ({
        ...now,
        ...commitMethodCard(now, openMethodCardWorkingCopy(now, group, id)),
      }),
      state,
    );
  return { cards, draft, rule: finished(draft), saveEachCard };
}
const beforeRecallShare = withEarlierWords(earlier.beforeRecallShare);
const beforeRecallSteps = withEarlierWords(earlier.beforeRecallSteps);
const { "legal-action": legalAction, ...otherConflicts } =
  earlier.beforeLargeGroups.conflictManagement;
const beforeLargeGroups = withEarlierWords({
  ...earlier.beforeLargeGroups,
  conflictManagement: {
    ...otherConflicts,
    // Its short text is not one of the sections a Rule stores.
    "legal-action": { processProtocol: legalAction.processProtocol },
  },
});
const { "membership-by-token": byToken, ...otherMembers } =
  earlier.beforeEightAgreements.membership;
const beforeEightAgreements = withEarlierWords({
  ...earlier.beforeEightAgreements,
  membership: otherMembers,
});
// Apart: beside it, Common bond opens with its whole library text, and the
// finished Rule stays the same. See settledMembershipSentences.test.ts.
const beforeTokenWords = withEarlierWords({
  membership: { "membership-by-token": byToken },
});

const copies: Array<[string, Rule]> = [
  ["A Profile copy", { ...own, title: `${own.title} 2` }],
  ["the library's earlier words", earlierRule],
  ["earlier agreements and the first Fair pay", earlierAgreementsRules[0]],
  ["earlier agreements and the second Fair pay", earlierAgreementsRules[1]],
  ["agreements that named no share for a recall", beforeRecallShare.rule],
  ["agreements with the shorter words on a recall", beforeRecallSteps.rule],
  ["agreements without words for large groups", beforeLargeGroups.rule],
  [
    "agreements without the words on owners and boards",
    beforeEightAgreements.rule,
  ],
  ["Membership by token with its older limit", beforeTokenWords.rule],
  ["An older Profile copy", { ...own, title: `${own.title} (Copy)` }],
  [
    "Make a copy",
    {
      title: "Elm Street Pantry",
      summary: null,
      document: throughDatabase(
        stripCopiedRuleDocument(own.document) as Record<string, unknown>,
      ),
    },
  ],
  ["A Profile copy of an older DAO Rule", olderDao],
  [
    "Make a copy of an older DAO Rule",
    {
      ...olderDao,
      summary: null,
      document: throughDatabase(
        stripCopiedRuleDocument(olderDao.document) as Record<string, unknown>,
      ),
    },
  ],
  [
    "A copy of an older DAO Rule stored only as text",
    {
      ...olderDao,
      document: (({ methodSelections: _cards, ...text }) => text)(
        olderDao.document,
      ),
    },
  ],
  ...Object.entries(useCases).map(([key, fixture]): [string, Rule] => [
    `Duplicate of the use case ${key}`,
    throughDatabase({
      title: fixture.title,
      summary: fixture.summary,
      document: normalizePublishedDocumentForEdit(fixture.document) as Record<
        string,
        unknown
      >,
    }),
  ]),
];

/** Opens every agreement in the dialog and presses Save with nothing changed. */
function openAndSaveEach(state: CreateFlowState): CreateFlowState {
  for (const group of [
    "communication",
    "membership",
    "decisionApproaches",
    "conflictManagement",
  ] as const)
    for (const id of CUSTOM_RULE_FACET_BY_GROUP.get(group)!.selectionIds(state))
      state = {
        ...state,
        ...commitMethodCard(state, openMethodCardWorkingCopy(state, group, id)),
      };
  return state;
}

describe.each(copies)("saving a copy made with %s", (_name, copy) => {
  it("is not an edit when nothing changed, on the first save or the next", () => {
    const first = save(copy);
    expect(publishedRuleSaveIsEdit(copy, first)).toBe(false);
    const second = save(first);
    expect(publishedRuleSaveIsEdit(first, second)).toBe(false);
  });

  it("is not an edit when the save drops a picked place from the document", () => {
    const stored = {
      ...copy,
      document: { ...copy.document, communityPlace: { id: 4711 } },
    };
    expect(publishedRuleSaveIsEdit(stored, copy)).toBe(false);
    expect(publishedRuleSaveIsEdit(stored, save(stored))).toBe(false);
  });

  it("is not an edit when only the title changed", () => {
    const renamed = save(copy, () => ({ title: "Another name" }));
    expect(renamed.title).toBe("Another name");
    expect(publishedRuleSaveIsEdit(copy, renamed)).toBe(false);
  });

  it("is not an edit when each value and agreement was taken out and put back", () => {
    let count = 0;
    const saved = save(copy, (opened) => {
      let state = opened;
      for (const id of opened.selectedCoreValueIds ?? [])
        for (const staysInList of [true, false]) {
          const { patch, removed } = deselectCoreValueInDraft(
            state,
            id,
            staysInList,
          );
          state = { ...state, ...patch };
          state = { ...state, ...putBackCoreValueInDraft(state, removed) };
          count += 1;
        }
      for (const id of opened.selectedCommunicationMethodIds ?? []) {
        const { patch, removed } = deselectMethodCard(
          state,
          "communication",
          id,
        );
        state = { ...state, ...patch };
        state = { ...state, ...putBackMethodCard(state, removed!) };
        count += 1;
      }
      return state;
    });
    expect(count).toBeGreaterThan(2);
    expect(publishedRuleSaveIsEdit(copy, saved)).toBe(false);
  });

  it("is an edit when a value was taken out", () => {
    const saved = save(
      copy,
      (state) =>
        deselectCoreValueInDraft(state, state.selectedCoreValueIds![0], false)
          .patch,
    );
    expect(publishedRuleSaveIsEdit(copy, saved)).toBe(true);
  });

  it.each<[string, (_state: CreateFlowState) => Partial<CreateFlowState>]>([
    ["the description", () => ({ communityContext: "Ours now." })],
    [
      "what a value means",
      ({ selectedCoreValueIds, coreValueDetailsByChipId }) => ({
        coreValueDetailsByChipId: {
          ...coreValueDetailsByChipId,
          [selectedCoreValueIds![0]]: { meaning: "Ours now.", signals: "" },
        },
      }),
    ],
    ["a card taken out", () => ({ selectedCommunicationMethodIds: [] })],
    ["a card added", () => ({ selectedMembershipMethodIds: ["open-access"] })],
    ["the picture", () => ({ communityAvatarUrl: "/api/uploads/new" })],
    ["the place", () => ({ communityLocation: "Portland, ME" })],
  ])("is an edit when the owner changes %s", (_part, change) => {
    expect(publishedRuleSaveIsEdit(copy, save(copy, change))).toBe(true);
  });
});

describe("a Rule stored before its lines and headings were printed as today", () => {
  const isUntouched = (stored: Rule) =>
    !publishedRuleSaveIsEdit(stored, save(stored));

  it.each([
    ["noMethod", []],
    ["noVote", ["consensus-decision-making"]],
  ])(
    "is no edit without the three quarters line it showed (%s)",
    (_ending, methods) => {
      const id = "changing-this-rule";
      const rule = finished({
        title: "Fern Street Pantry",
        selectedDecisionApproachIds: [...methods, id],
        decisionApproachDetailsById: { [id]: decisionApproachPresetFor(id) },
      });
      const oldLine = {
        label: "Consensus level",
        body: "At least three quarters of those who vote",
      };
      // The line was never stored, so it is gone without a save as well.
      const shown = ({ document }: Rule) =>
        parsePublishedDocumentForCommunityRuleDisplay(document);
      for (const version of [rule, save(rule)]) {
        expect(JSON.stringify(version)).not.toContain('"consensusLevel"');
        expect(JSON.stringify(shown(version))).toContain("Changing this Rule");
        for (const line of [
          oldLine.body,
          decisionApproaches.consensusLevelDisplay.supermajorityShare,
        ]) {
          expect(JSON.stringify(shown(version))).not.toContain(line);
        }
      }
      expect(isUntouched(rule)).toBe(true);

      const sections = shown(rule);
      sections
        .flatMap(({ entries }) => entries)
        .find(({ title }) => title === "Changing this Rule")!
        .blocks!.push(oldLine);
      const asText = { ...rule, document: { sections } };
      expect(isUntouched(asText)).toBe(true);
      expect(JSON.stringify(save(asText))).toContain(oldLine.body);
    },
  );

  it.each(Object.entries(useCases))(
    "is no edit when it is a copy of %s with the added headings",
    (_key, { title, document }) => {
      const copy = normalizePublishedDocumentForEdit(document) as {
        coreValues: Array<{ meaning: string; signals: string }>;
        methodSelections: Record<
          string,
          Array<{ id: string; sections: Record<string, unknown> }>
        >;
        customMethodCardFieldBlocksById?: Record<
          string,
          Array<{ blockTitle: string; placeholderText: string }>
        >;
      };
      for (const value of copy.coreValues) {
        const [meaning, ...rest] = value.meaning.split("\n\n");
        Object.assign(value, { meaning, signals: rest.join("\n\n") });
      }
      const added = copy.customMethodCardFieldBlocksById ?? {};
      for (const { id, sections } of Object.values(
        copy.methodSelections,
      ).flat()) {
        if (added[id]?.[0].blockTitle !== "") continue;
        const [opening, ...others] = added[id];
        sections[Object.keys(sections)[0]] = opening.placeholderText;
        if (others.length > 0) added[id] = others;
        else delete added[id];
      }
      expect(
        isUntouched(throughDatabase({ title, summary: null, document: copy })),
      ).toBe(true);
    },
  );

  it("is no edit when its values are in another order than people see them", () => {
    const values = [
      { id: "trust", label: "Trust" },
      { id: "ecology", label: "Ecology" },
      { id: "tool-care", label: "Tool care" },
      { id: "consent", label: "Consent" },
    ];
    const rule = finished({
      ...ownState,
      selectedCoreValueIds: values.map(({ id }) => id),
      coreValuesChipsSnapshot: values.map((value) => ({
        ...value,
        state: "selected",
      })),
    });
    expect(isUntouched(rule)).toBe(true);
    expect(save(rule).document).toMatchObject(rule.document);
    expect(rule.document.coreValues).toMatchObject(
      values.map(({ label }) => ({ label })),
    );
  });

  it("is no edit when its cards are in another order than the library's", () => {
    const { methodSelections } = own.document as {
      methodSelections: Record<string, unknown[]>;
    };
    const document = {
      ...own.document,
      methodSelections: {
        ...methodSelections,
        communication: [...methodSelections.communication].reverse(),
      },
    };
    const stored = { ...own, document };
    expect(isUntouched(stored)).toBe(true);
    expect(
      (save(stored).document.methodSelections as typeof methodSelections)
        .communication,
    ).toEqual(document.methodSelections.communication);
  });
});

describe("publishedRuleSaveIsEdit", () => {
  it("is not an edit when library agreements added untouched are opened and saved", () => {
    const added = (
      [
        ["communication", "signal"],
        ["membership", "ending-a-membership"],
        ["decisionApproaches", "supermajority-rule"],
        ["conflictManagement", "safety-lead"],
      ] as const
    ).reduce<CreateFlowState>(
      (state, [group, id]) => ({
        ...state,
        ...commitMethodCard(state, openMethodCardWorkingCopy(state, group, id)),
      }),
      {
        title: "Fern Street Pantry",
        selectedCoreValueIds: ownState.selectedCoreValueIds,
        coreValuesChipsSnapshot: ownState.coreValuesChipsSnapshot,
      },
    );
    const rule = finished(added);
    expect(JSON.stringify(rule.document)).toContain(
      JSON.stringify(supermajority.sections.corePrinciple),
    );
    const saved = save(rule, openAndSaveEach);
    expect(publishedRuleSaveIsEdit(rule, saved)).toBe(false);
    expect(publishedRuleSaveIsEdit(saved, save(saved, openAndSaveEach))).toBe(
      false,
    );
  });

  it("opens an agreement with the library's earlier words, not today's, and calls it unchanged", () => {
    const state = createFlowStateForEditingPublishedRule({
      id: "r1",
      ...earlierAgreementsRules[0],
    });
    for (const [group, id, words] of [
      [
        "decisionApproaches",
        "petition-and-referendum",
        { stepByStepInstructions: earlier.petitionSteps },
      ],
      [
        "conflictManagement",
        "safety-lead",
        { corePrinciple: earlier.safetyLeadCorePrinciple },
      ],
    ] as const) {
      const card = openMethodCardWorkingCopy(state, group, id);
      expect(card.details).toMatchObject(words);
      expect(differsFromLibraryCard(card)).toBe(false);
    }
  });

  describe("with Lazy consensus", () => {
    const id = "lazy-consensus";
    const { consensusLevel: _library, ...library } =
      decisionApproachPresetFor(id);
    // The dialog ticks every scope of an untouched agreement.
    const words = {
      ...library,
      selectedApplicableScope: library.applicableScope,
    };
    const draftAt = (consensusLevel?: number): CreateFlowState => ({
      ...ownState,
      selectedDecisionApproachIds: [id],
      decisionApproachDetailsById: {
        [id]:
          consensusLevel === undefined ? words : { ...words, consensusLevel },
      },
      // Only a draft with this section stores the printed line in its Rule.
      sections: [
        {
          categoryName: "Decision-making",
          entries: [{ title: "Lazy consensus", body: "" }],
        },
      ],
    });
    const TODAY = "Every active member. Saying nothing counts as consent.";
    const LINES = [
      TODAY,
      "Every active member. Silence counts as consent.",
      "All of the members we ask. Saying nothing counts as a yes.",
    ];
    const ruleWith = (level: number | undefined, line: string): Rule => {
      const rule = finished(draftAt(level));
      const text = JSON.stringify(rule.document);
      expect(text).toContain(`"body":"${TODAY}"`);
      return {
        ...rule,
        document: JSON.parse(text.replaceAll(TODAY, line)),
      };
    };

    it.each(
      [0, undefined, 100].flatMap((level) =>
        LINES.map((line) => [level, line] as const),
      ),
    )("finds nothing new at %s, printed as %s", (level, line) => {
      const rule = ruleWith(level, line);
      expect(publishedRuleSaveIsEdit(rule, save(rule))).toBe(false);
      expect(publishedRuleSaveIsEdit(rule, save(rule, openAndSaveEach))).toBe(
        false,
      );
      for (const other of [0, undefined, 100]) {
        const last = { id: "r1", ...rule };
        expect(publishedRuleSaveIsEdit(rule, finished(draftAt(other)))).toBe(
          false,
        );
        expect(publishedRuleWasMadeFrom(draftAt(other), last)).toBe(true);
        expect(
          createFlowStateMatchesPublishedRule(
            {
              ...createFlowStateForEditingPublishedRule(last),
              decisionApproachDetailsById:
                draftAt(other).decisionApproachDetailsById,
            },
            last,
          ),
        ).toBe(true);
      }
    });

    it("sees a new level", () => {
      const rule = ruleWith(0, TODAY);
      expect(publishedRuleSaveIsEdit(rule, finished(draftAt(75)))).toBe(true);
      expect(publishedRuleWasMadeFrom(draftAt(75), { id: "r1", ...rule })).toBe(
        false,
      );
    });

    it("sees a new level, and only that, when the save drops a picked place", () => {
      for (const level of [0, undefined, 100]) {
        const rule = ruleWith(level, TODAY);
        const stored = {
          ...rule,
          document: { ...rule.document, communityPlace: { id: 4711 } },
        };
        for (const other of [0, undefined, 100]) {
          expect(
            publishedRuleSaveIsEdit(stored, finished(draftAt(other))),
          ).toBe(false);
        }
        expect(publishedRuleSaveIsEdit(stored, finished(draftAt(75)))).toBe(
          true,
        );
      }
    });
  });

  it("neither brings back nor counts the words an older version stored for changes", () => {
    const older = {
      ...own,
      document: { ...own.document, howToSuggestChanges: "Email Maya" },
    };
    const opened = createFlowStateForEditingPublishedRule({
      id: "r1",
      ...older,
    });
    expect(JSON.stringify(opened)).not.toContain("Email Maya");
    const saved = save(older);
    expect(saved.document).not.toHaveProperty("howToSuggestChanges");
    expect(publishedRuleSaveIsEdit(older, saved)).toBe(false);
    expect(
      publishedRuleSaveIsEdit(
        older,
        save(older, () => ({ communityLocation: "Portland, ME" })),
      ),
    ).toBe(true);
  });

  it("finishes and saves the library's earlier words as the draft holds them", () => {
    for (const { document } of [earlierRule, save(earlierRule)]) {
      const { coreValues, methodSelections } = document as {
        coreValues: Array<{ chipId: string; meaning: string }>;
        methodSelections: {
          decisionApproaches: Array<{ sections: { corePrinciple: string } }>;
        };
      };
      expect(coreValues.map(({ meaning }) => meaning)).toEqual([
        earlier.valueMeanings.accessibility,
        earlier.valueMeanings.accountability,
      ]);
      expect(
        methodSelections.decisionApproaches[0].sections.corePrinciple,
      ).toBe(earlier.supermajorityCorePrinciple);
      expect(JSON.stringify(document)).not.toContain(
        supermajority.sections.corePrinciple,
      );
    }
    expect(save(earlierRule)).toEqual({
      ...earlierRule,
      document: {
        ...earlierRule.document,
        surfaceColor: expect.any(String),
      },
    });
  });

  it.each([0, 1])(
    "finishes and saves earlier agreements with Fair pay text %i as they were",
    (i) => {
      const rule = earlierAgreementsRules[i];
      for (const { document } of [rule, save(rule)]) {
        const text = JSON.stringify(document);
        for (const words of [
          earlier.fairPayMeanings[i],
          earlier.petitionSteps,
          earlier.safetyLeadCorePrinciple,
        ]) {
          expect(text).toContain(JSON.stringify(words));
        }
        for (const words of [
          earlier.fairPayMeanings[1 - i],
          sectionsOf(decisionApproaches.methods, "petition-and-referendum")
            .stepByStepInstructions,
          sectionsOf(conflictManagement.methods, "safety-lead").corePrinciple,
        ]) {
          expect(text).not.toContain(JSON.stringify(words));
        }
        const { methodSelections } = document as {
          methodSelections: Record<string, Array<Record<string, unknown>>>;
        };
        const emergency = methodSelections.decisionApproaches.find(
          ({ id }) => id === "emergency-decisions",
        )!.sections as Record<string, unknown>;
        expect(emergency.selectedApplicableScope).toEqual(
          earlier.emergencyScopes,
        );
      }
    },
  );

  it.each([
    ["the share for a recall", beforeRecallShare, 9],
    ["the later words on a recall", beforeRecallSteps, 5],
    ["the words for large groups", beforeLargeGroups, 10],
    ["the words on owners and boards", beforeEightAgreements, 7],
    ["the newer limit on tokens", beforeTokenWords, 1],
  ])(
    "keeps the words from before %s, in a draft and a finished Rule",
    (_, before, count) => {
      const { cards, draft, rule, saveEachCard } = before;
      const opened = createFlowStateForEditingPublishedRule({
        id: "r1",
        ...rule,
      });
      const stored = [
        rule,
        save(rule),
        save(rule, saveEachCard),
        finished(saveEachCard(draft)),
      ];
      const library = {
        communication: communication.methods,
        conflictManagement: conflictManagement.methods,
        decisionApproaches: decisionApproaches.methods,
        membership: membership.methods,
      };
      expect(cards).toHaveLength(count);
      for (const { group, id, words } of cards) {
        const [[field, text]] = Object.entries(words);
        const today = (
          sectionsOf<{ id: string; sections: object }>(
            library[group],
            id,
          ) as Record<string, string>
        )[field];
        for (const { document } of stored) {
          expect(JSON.stringify(document)).toContain(JSON.stringify(text));
          expect(JSON.stringify(document)).not.toContain(JSON.stringify(today));
        }
        for (const state of [draft, opened]) {
          const card = openMethodCardWorkingCopy(state, group, id);
          expect(card.details).toMatchObject(words);
          expect(differsFromLibraryCard(card), id).toBe(false);
        }
      }
      for (const saved of stored) {
        expect(publishedRuleSaveIsEdit(rule, saved)).toBe(false);
      }
    },
  );

  it("prints no summary for a renamed agreement that kept the library's", () => {
    const row = (supportText: string) => {
      const draft = earlierAgreementsDraft(earlier.fairPayMeanings[0]);
      const { document } = finished({
        ...draft,
        customMethodCardMetaById: {
          "ending-a-membership": { label: "Goodbyes", supportText },
        },
      });
      const { methodSelections } = document as {
        methodSelections: { membership: Array<Record<string, unknown>> };
      };
      return methodSelections.membership[0];
    };
    const today = membership.methods.find(
      ({ id }) => id === "ending-a-membership",
    )!.supportText;
    expect(row(today).label).toBe("Goodbyes");
    expect(row(today)).not.toHaveProperty("supportText");
    expect(row(earlier.endingAMembershipSummary)).toEqual(row(today));
    const own = `${earlier.endingAMembershipSummary} Ours.`;
    expect(row(own).supportText).toBe(own);
  });

  it("keeps a value that left the list, in a copy and after Edit too", () => {
    const [retired] = coreValues.retiredValues;
    const rule = finished({
      ...ownState,
      selectedCoreValueIds: ["ecology", retired.id],
      coreValuesChipsSnapshot: [
        { id: "ecology", label: "Ecology", state: "selected" },
        { id: retired.id, label: retired.label, state: "selected" },
      ],
      coreValueDetailsByChipId: {
        ecology: { meaning: "We waste less.", signals: "" },
        [retired.id]: { meaning: retired.meaning, signals: retired.signals },
      },
    });
    const row = {
      chipId: "leadership",
      label: "Leadership",
      meaning: retired.meaning,
      signals: retired.signals,
    };
    expect(rule.document.coreValues).toContainEqual(row);
    const saved = save(rule);
    expect(saved.document.coreValues).toEqual(rule.document.coreValues);
    expect(publishedRuleSaveIsEdit(rule, saved)).toBe(false);

    const copy = {
      ...rule,
      document: throughDatabase(
        stripCopiedRuleDocument(rule.document) as Record<string, unknown>,
      ),
    };
    expect(save(copy).document.coreValues).toContainEqual(row);

    const asText = normalizePublishedDocumentForEdit({
      sections: [
        {
          categoryName: "Values",
          entries: [{ title: retired.label, body: retired.meaning }],
        },
      ],
    });
    expect(asText.coreValues).toEqual([{ ...row, signals: "" }]);
  });

  it("is not an edit when the stored Rule is sent back as it is", () => {
    expect(publishedRuleSaveIsEdit(own, throughDatabase(own))).toBe(false);
  });

  it("keeps Weighted voting and its level in an older DAO Rule, and sees a new level", () => {
    const opened = createFlowStateForEditingPublishedRule({
      id: "r1",
      ...olderDao,
    });
    expect(opened.selectedDecisionApproachIds).toEqual(["weighted-voting"]);
    const details = opened.decisionApproachDetailsById!["weighted-voting"];
    expect(details.consensusLevel).toBe(51);
    const moved = save(olderDao, () => ({
      decisionApproachDetailsById: {
        "weighted-voting": { ...details, consensusLevel: 67 },
      },
    }));
    expect(publishedRuleSaveIsEdit(olderDao, moved)).toBe(true);
  });

  it("changes nothing in the stored document when nobody touched it", () => {
    const colored = {
      ...own,
      document: { ...own.document, surfaceColor: "hsl(145, 92%, 89%)" },
    };
    expect(save(colored)).toEqual(colored);
  });

  it("is not an edit when only the photo's color came out a shade different", () => {
    const colored = {
      ...own,
      document: { ...own.document, surfaceColor: "hsl(23, 48%, 82%)" },
    };
    const saved = save(colored, () => ({
      previewSurfaceColor: "hsl(24, 48%, 82%)",
    }));
    expect(saved.document.surfaceColor).toBe("hsl(24, 48%, 82%)");
    expect(publishedRuleSaveIsEdit(colored, saved)).toBe(false);
  });

  it("counts a save as an edit when the stored document cannot be opened", () => {
    const broken = {
      summary: null,
      document: { methodSelections: { communication: [null] } },
    };
    expect(publishedRuleSaveIsEdit(broken, own)).toBe(true);
  });
});

describe("a Rule saved before a picture's file name was printed", () => {
  it("is not edited by a save that changes nothing", () => {
    const now = finished({
      ...ownState,
      sections: [
        {
          categoryName: "Communication",
          entries: [{ title: "Shed board", body: "By the door" }],
        },
      ],
      customMethodCardFieldBlocksById: {
        "shed-board": [
          {
            kind: "upload",
            id: "u1",
            blockTitle: "Where it hangs",
            fileName: "shed.png",
            assetUrl: "/api/uploads/550e8400-e29b-41d4-a716-446655440001",
          },
        ],
      },
    });
    const name = /,?"imageName":"shed.png"/;
    const text = JSON.stringify(now);
    expect(text).toMatch(name);
    const older: Rule = JSON.parse(text.replace(name, "").replace("{,", "{"));
    expect(JSON.stringify(older)).not.toContain("imageName");

    expect(publishedRuleSaveIsEdit(older, save(older))).toBe(false);
    expect(
      publishedRuleSaveIsEdit(
        older,
        save(older, () => ({ communityContext: "We share tools." })),
      ),
    ).toBe(true);
  });
});

describe("added sections of what is not in the Rule", () => {
  const sections = [
    { kind: "text", id: "t1", blockTitle: "Who", placeholderText: "Not yet" },
    {
      kind: "upload",
      id: "u1",
      blockTitle: "Plan",
      fileName: "shed-plan.pdf",
      assetUrl: "/api/uploads/550e8400-e29b-41d4-a716-446655440001",
    },
  ] as const;
  const draft = {
    ...ownState,
    selectedCoreValueIds: ["ecology", "tools-first"],
    coreValuesChipsSnapshot: [
      ...ownState.coreValuesChipsSnapshot!,
      { id: "tools-first", label: "Tools first", state: "selected" },
    ],
    customMethodCardFieldBlocksById: {
      ...ownState.customMethodCardFieldBlocksById,
      "tools-first": [...sections],
    },
  } as CreateFlowState;
  const takenOut = {
    ...draft,
    ...deselectCoreValueInDraft(draft, "tools-first", true).patch,
  };
  const inDocument = ({ document }: Rule) =>
    document.customMethodCardFieldBlocksById as Record<string, unknown>;

  const words = {
    label: "Tools first",
    details: { meaning: "", signals: "" },
    blocks: [...sections],
  };
  const onlyKept = {
    ...ownState,
    ...keepCoreValueInDraft(ownState, "tools-first", words),
  };

  it.each([
    ["taken out", takenOut],
    ["only kept", onlyKept],
  ])(
    "stay out with a value that was %s, and come with it when it is added",
    (_, value) => {
      expect(
        value.customMethodCardFieldBlocksById?.["tools-first"],
      ).toHaveLength(2);
      const without = finished(value);
      expect(Object.keys(inDocument(without))).toEqual(["shed-board"]);
      expect(JSON.stringify(without)).not.toContain("shed-plan.pdf");

      const added = {
        ...value,
        ...addCoreValueToDraft(value, "tools-first", words),
      };
      expect(inDocument(finished(added))["tools-first"]).toEqual(sections);
    },
  );

  it("stay out with an agreement of one's own that is not picked, and come with it when it is", () => {
    const { selectedCommunicationMethodIds, ...unpicked } = ownState;
    expect(inDocument(finished(unpicked))).toBeUndefined();
    expect(
      Object.keys(
        inDocument(finished({ ...unpicked, selectedCommunicationMethodIds })),
      ),
    ).toEqual(["shed-board"]);
  });

  it("go when an older Rule that holds them is saved, which is no edit", () => {
    const older: Rule = {
      ...own,
      document: {
        ...own.document,
        customMethodCardFieldBlocksById: {
          ...inDocument(own),
          "tools-first": [...sections],
        },
      },
    };
    const saved = save(older);
    expect(Object.keys(inDocument(saved))).toEqual(["shed-board"]);
    expect(publishedRuleSaveIsEdit(older, saved)).toBe(false);
    expect(publishedRuleSaveIsEdit(older, save(saved))).toBe(false);
    expect(
      publishedRuleWasMadeFrom(ownState, {
        id: "r1",
        ...older,
      } as StoredLastPublishedRule),
    ).toBe(true);

    const changed = save(older, () => ({
      customMethodCardFieldBlocksById: { "shed-board": [sections[0]] },
    }));
    expect(publishedRuleSaveIsEdit(older, changed)).toBe(true);
  });
});

describe("added sections of what is stored under its old id", () => {
  const section = (text: string) => [
    {
      kind: "text" as const,
      id: "s1",
      blockTitle: "Who",
      placeholderText: text,
    },
  ];
  const SELECTED = {
    communication: "selectedCommunicationMethodIds",
    membership: "selectedMembershipMethodIds",
    decisionApproaches: "selectedDecisionApproachIds",
    conflictManagement: "selectedConflictManagementIds",
  } as const;
  const inDocument = ({ document }: Rule) =>
    document.customMethodCardFieldBlocksById;

  /** A draft from before the ids changed, with one agreement or value picked. */
  const draftWith = (
    deck: DeckId | null,
    id: string,
    blocks: Record<string, unknown> = { [id]: section("Everyone") },
  ) =>
    ({
      title: "Fern Street Pantry",
      communityContext: "We share food.",
      selectedCommunicationMethodIds: ["signal"],
      ...(deck
        ? { [SELECTED[deck]]: [id] }
        : {
            selectedCoreValueIds: [id],
            coreValuesChipsSnapshot: [{ id, label: "Care", state: "selected" }],
          }),
      customMethodCardFieldBlocksById: blocks,
    }) as unknown as CreateFlowState;

  const renamed: Array<[DeckId | null, string, string]> = [
    ...Object.entries(idAliases.methods).flatMap(([deck, ids]) =>
      Object.keys(ids).flatMap((id): Array<[DeckId, string, string]> => {
        const next = resolveMethodId(deck as DeckId, id);
        return next ? [[deck as DeckId, id, next.id]] : [];
      }),
    ),
    ...Object.keys(idAliases.coreValues.oldPositionToNewId).flatMap(
      (id): Array<[null, string, string]> => {
        const next = resolveCoreValueId(id);
        return next ? [[null, id, next]] : [];
      },
    ),
  ];

  it.each(renamed)("stay through Edit and save, %s: %s", (deck, id, newId) => {
    const draft = draftWith(deck, id);
    const stored = finished(draft);
    expect(inDocument(stored)).toEqual({ [id]: section("Everyone") });
    expect(withoutExtraSections(stored.document)).toEqual(stored.document);
    expect(
      publishedRuleWasMadeFrom(draft, {
        id: "r1",
        ...stored,
      } as StoredLastPublishedRule),
    ).toBe(true);

    expect(inDocument(finished(migrateLegacyCreateFlowState(draft)))).toEqual({
      [newId]: section("Everyone"),
    });
    // One whose card moved to another deck stays as the community's own.
    const isKeptApart = deck && resolveMethodId(deck, id)!.deck !== deck;
    const savedId = isKeptApart ? "custom-custom-method" : newId;
    const kept = { [savedId]: section("Everyone") };
    const saved = save(stored);
    expect(inDocument(saved)).toEqual(kept);
    expect(inDocument(save(saved))).toEqual(kept);
    expect(publishedRuleSaveIsEdit(stored, saved)).toBe(false);

    const changed = save(stored, () => ({
      customMethodCardFieldBlocksById: { [savedId]: section("Members") },
    }));
    expect(publishedRuleSaveIsEdit(stored, changed)).toBe(true);
  });

  it("do not give way to those of an agreement that is not in the Rule", () => {
    const stored = finished(
      draftWith("conflictManagement", "ad-hoc-arbitration"),
    );
    const older: Rule = {
      ...stored,
      document: {
        ...stored.document,
        customMethodCardFieldBlocksById: {
          "ad-hoc-arbitration": section("Everyone"),
          "non-binding-arbitration": section("Nobody"),
        },
      },
    };
    const saved = save(older);
    expect(inDocument(saved)).toEqual({
      "non-binding-arbitration": section("Everyone"),
    });
    expect(publishedRuleSaveIsEdit(older, saved)).toBe(false);
    expect(publishedRuleSaveIsEdit(older, save(stored))).toBe(false);
  });
});
