import { describe, expect, it } from "vitest";
import type { CreateFlowState } from "../../app/(app)/create/types";
import {
  createFlowStateForEditingPublishedRule,
  publishedRuleSaveIsEdit,
  publishedRuleWasMadeFrom,
} from "../../lib/create/beginEditingPublishedRule";
import { buildPublishPayload } from "../../lib/create/buildPublishPayload";
import {
  addCoreValueToDraft,
  deselectCoreValueInDraft,
  putBackCoreValueInDraft,
} from "../../lib/create/coreValueChipFacet";
import {
  deselectMethodCard,
  putBackMethodCard,
} from "../../lib/create/methodCardWorkingCopy";
import { stripCopiedRuleDocument } from "../../lib/create/copiedRuleDocument";
import { decisionApproachPresetFor } from "../../lib/create/finalReviewChipPresets";
import type { StoredLastPublishedRule } from "../../lib/create/lastPublishedRule";
import { normalizePublishedDocumentForEdit } from "../../lib/create/normalizePublishedDocumentForEdit";
import { parsePublishedDocumentForCommunityRuleDisplay } from "../../lib/create/publishedDocumentToDisplaySections";
import { keepStoredTypeAndPlace } from "../../lib/create/publishedRuleAnalytics";
import useCases from "../../messages/en/pages/useCasesCompletedRules.json";
import coreValues from "../../messages/en/create/customRule/coreValues.json";
import decisionApproaches from "../../messages/en/create/customRule/decisionApproaches.json";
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
  howToSuggestChanges: "Come to the Sunday meeting",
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
      ...supermajority.sections,
      corePrinciple: earlier.supermajorityCorePrinciple,
    },
  },
} as unknown as CreateFlowState;
const earlierRule = finished(earlierDraft);

const copies: Array<[string, Rule]> = [
  ["A Profile copy", { ...own, title: `${own.title} 2` }],
  ["the library's earlier words", earlierRule],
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
    [
      "how to suggest changes",
      () => ({ howToSuggestChanges: "Email Maya instead" }),
    ],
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
        expect(JSON.stringify(shown(version))).not.toContain(oldLine.body);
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
  it("brings how to suggest changes back, and clears another draft's words", () => {
    const open = (document: Record<string, unknown>) => ({
      howToSuggestChanges: "From another draft",
      ...createFlowStateForEditingPublishedRule({ id: "r1", ...own, document }),
    });
    expect(open(own.document).howToSuggestChanges).toBe(
      "Come to the Sunday meeting",
    );
    expect(open({ sections: [] }).howToSuggestChanges).toBeUndefined();
    expect(publishedRuleSaveIsEdit(own, save(own))).toBe(false);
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

  it("stay out with a value that was taken out, and come with it when it is added", () => {
    expect(
      takenOut.customMethodCardFieldBlocksById?.["tools-first"],
    ).toHaveLength(2);
    const without = finished(takenOut);
    expect(Object.keys(inDocument(without))).toEqual(["shed-board"]);
    expect(JSON.stringify(without)).not.toContain("shed-plan.pdf");

    const added = {
      ...takenOut,
      ...addCoreValueToDraft(takenOut, {
        id: "tools-first",
        label: "Tools first",
        details: { meaning: "", signals: "" },
      }),
    };
    expect(inDocument(finished(added))["tools-first"]).toEqual(sections);
  });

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
