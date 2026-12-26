import { describe, expect, it } from "vitest";
import type { CreateFlowState } from "../../app/(app)/create/types";
import { publishedRuleSaveIsEdit } from "../../lib/create/beginEditingPublishedRule";
import { buildPublishPayload } from "../../lib/create/buildPublishPayload";
import { stripCopiedRuleDocument } from "../../lib/create/copiedRuleDocument";
import { withoutLibraryWordingRecord } from "../../lib/create/finishedCardWording";
import { methodSupportTextFor } from "../../lib/create/finalReviewChipPresets";
import { customMethodCardFieldBlocksByIdSchema } from "../../lib/create/customMethodCardFieldBlocks";
import { consensusSentence } from "../../lib/create/consensusShare";
import { printedConsensusLevel } from "../../lib/create/ruleSectionsFromMethodSelections";
import {
  commitMethodCard,
  decisionStepsWithShare,
  methodCardConsensusLevel,
  openMethodCardWorkingCopy,
  type MethodCardDetails,
} from "../../lib/create/methodCardWorkingCopy";
import { normalizePublishedDocumentForEdit } from "../../lib/create/normalizePublishedDocumentForEdit";
import { PREVIEW_SURFACE_TINTS } from "../../lib/create/previewSurfaceColor";
import { createFlowStateFromPublishedRule } from "../../lib/create/publishedDocumentToCreateFlowState";
import { parsePublishedDocumentForCommunityRuleDisplay } from "../../lib/create/publishedDocumentToDisplaySections";
import {
  buildPrintableRuleHtmlDocument,
  exportStoredRuleAsMarkdown,
} from "../../lib/create/ruleExport";
import { buildRuleExportDocument } from "../../lib/create/ruleExportModel";
import type { MethodFacetGroupKey } from "../../lib/create/removeMethodCardFromFacetSelection";
import { createFlowStateSchema } from "../../lib/server/validation/createFlowSchemas";
import earlier from "../fixtures/earlierLibraryWords.json";
import { savedCardsInDeckOrder, savedCardsState } from "../fixtures/savedCards";

function finish(state: CreateFlowState): Record<string, unknown> {
  const result = buildPublishPayload(state);
  if (result.ok === false) throw new Error(result.error);
  return JSON.parse(JSON.stringify(result.document)) as Record<string, unknown>;
}

function edit(document: Record<string, unknown>): Partial<CreateFlowState> {
  return createFlowStateFromPublishedRule({
    id: "rule-1",
    title: "Tern Street Tool Library",
    summary: "We lend tools to our neighbors.",
    document,
  });
}

function printedCard(document: Record<string, unknown>, title: string) {
  const entry = parsePublishedDocumentForCommunityRuleDisplay(document)
    .flatMap((section) => section.entries)
    .find((row) => row.title === title);
  if (!entry) throw new Error(`${title} is not in the Rule`);
  return { body: entry.body, blocks: entry.blocks };
}

describe("a saved draft", () => {
  it("is stored by the server with every card as it was written", () => {
    const stored = createFlowStateSchema.parse(
      JSON.parse(JSON.stringify(savedCardsState)),
    );
    expect(stored).toEqual(savedCardsState);
  });
});

describe("a finished Rule opened for editing", () => {
  const document = finish(savedCardsState);
  const reopened = edit(document);

  it("brings back every card, its words, its name and its added parts", () => {
    expect(reopened.selectedCommunicationMethodIds).toEqual(
      savedCardsInDeckOrder.communication,
    );
    expect(reopened.selectedMembershipMethodIds).toEqual(
      savedCardsInDeckOrder.membership,
    );
    expect(reopened.selectedDecisionApproachIds).toEqual(
      savedCardsInDeckOrder.decisionApproaches,
    );
    expect(reopened.selectedConflictManagementIds).toEqual(
      savedCardsInDeckOrder.conflictManagement,
    );
    expect(reopened).toMatchObject({
      communicationMethodDetailsById:
        savedCardsState.communicationMethodDetailsById,
      membershipMethodDetailsById: savedCardsState.membershipMethodDetailsById,
      decisionApproachDetailsById: savedCardsState.decisionApproachDetailsById,
      conflictManagementDetailsById:
        savedCardsState.conflictManagementDetailsById,
      customMethodCardMetaById: savedCardsState.customMethodCardMetaById,
      customMethodCardFieldBlocksById:
        savedCardsState.customMethodCardFieldBlocksById,
    });
  });

  // Rules finished before the card's color was stored open on the first tint.
  it("finishes to the same Rule again when nothing was changed", () => {
    expect(finish(reopened)).toEqual({
      ...document,
      surfaceColor: PREVIEW_SURFACE_TINTS[0],
    });
  });
});

describe("a finished Rule on the page", () => {
  const document = finish(savedCardsState);

  // The PDF prints the export document's sections as they stand.
  it("keeps the deck's order on screen, in RULE.md, in Print and in the PDF", () => {
    const saved = document.methodSelections as Record<
      string,
      { id: string; label: string }[]
    >;
    const cards = Object.values(savedCardsInDeckOrder).flatMap((ids) =>
      ids.map((id) => {
        const card = Object.values(saved)
          .flat()
          .find((entry) => entry.id === id);
        return card!.label;
      }),
    );
    const inOrder = (titles: string[]) =>
      titles.filter((title) => cards.includes(title));
    const rule = { id: "rule-1", title: "Tern Street Tool Library", document };
    const origin = "https://example.org";

    expect(
      inOrder(
        parsePublishedDocumentForCommunityRuleDisplay(document).flatMap(
          ({ entries }) => entries.map(({ title }) => title),
        ),
      ),
    ).toEqual(cards);
    expect(
      inOrder(
        buildRuleExportDocument(rule, origin).sections.flatMap((section) =>
          section.cards.map(({ title }) => title),
        ),
      ),
    ).toEqual(cards);
    const headings = (text: string, pattern: RegExp) =>
      inOrder([...text.matchAll(pattern)].map((match) => match[1]!.trim()));
    expect(
      headings(exportStoredRuleAsMarkdown(rule, origin), /^#+ (.+)$/gm),
    ).toEqual(cards);
    expect(
      headings(
        buildPrintableRuleHtmlDocument(rule, origin),
        /<h\d[^>]*>([^<]+)<\/h\d>/g,
      ),
    ).toEqual(cards);
  });

  it("prints each kind of added part and leaves the empty one out", () => {
    expect(printedCard(document, "Tuesday radio net")).toEqual({
      body: "We check in by radio when the power is out.",
      blocks: [
        {
          label: "How it works",
          body: "Channel 5 at 7 pm.\n\nThe caller keeps a list.",
        },
        { label: "Who calls", body: "Shed keepers, Drivers" },
        {
          label: "Map",
          body: "relay-map.pdf",
          fileUrl: "/api/uploads/4d0c1a9e-1111-4222-8333-944445555666",
        },
        { label: "How many answer", body: "60%" },
      ],
    });
  });

  it("prints only the parts a card has words for", () => {
    expect(printedCard(document, "How we run meetings").blocks).toEqual([
      {
        label: "How it works",
        body: "We meet on the first Sunday.\n\nSomeone new chairs each time.",
      },
    ]);
  });

  it("prints only the name of a card with no words", () => {
    for (const title of ["In-person meetings", "Friends of the library"]) {
      expect(printedCard(document, title)).toEqual({
        body: "",
        blocks: undefined,
      });
    }
  });

  it("prints no consensus level on the community's own decision card", () => {
    expect(printedCard(document, "Harvest vote").blocks).toEqual([
      { label: "How it works", body: "One bean each." },
    ]);
  });
});

describe("a finished Rule saved before the decks were remade", () => {
  const old = {
    coreValues: [],
    methodSelections: {
      communication: [
        {
          id: "signal",
          label: "Signal",
          sections: {
            corePrinciple: "",
            logisticsAdmin: "",
            codeOfConduct: "",
          },
        },
      ],
      membership: [
        {
          id: "application-review",
          label: "Application review",
          sections: {
            eligibility: "Neighbors.",
            joiningProcess: "",
            expectations: "",
          },
        },
      ],
      decisionApproaches: [
        {
          id: "decision-speeds",
          label: "Decision speeds",
          sections: {
            corePrinciple: "Small things move fast.",
            applicableScope: [],
            selectedApplicableScope: [],
            stepByStepInstructions: "",
            objectionsDeadlocks: "",
          },
        },
      ],
    },
  };

  it("opens on the new cards and keeps the words", () => {
    const reopened = edit(old);
    expect(reopened).toMatchObject({
      selectedCommunicationMethodIds: ["signal"],
      selectedMembershipMethodIds: ["application-and-review"],
      selectedDecisionApproachIds: ["when-to-ask-the-group"],
      membershipMethodDetailsById: {
        "application-and-review": { eligibility: "Neighbors." },
      },
      decisionApproachDetailsById: {
        "when-to-ask-the-group": { corePrinciple: "Small things move fast." },
      },
    });
  });
});

describe("a finished Rule stored only as text", () => {
  it("can be edited and finished again", () => {
    const reopened = edit({
      sections: [
        {
          categoryName: "Decision-making",
          entries: [
            {
              title: "Changing this Rule",
              body: "We change it at the yearly meeting.",
            },
          ],
        },
      ],
    });
    expect(printedCard(finish(reopened), "Changing this Rule").blocks).toEqual([
      { label: "", body: "We change it at the yearly meeting." },
    ]);
  });

  const decisionInText = (title: string, level: string, steps = "") => ({
    sections: [
      {
        categoryName: "Decision-making",
        entries: [
          {
            title,
            body: "",
            blocks: [
              { label: "Core principle", body: "We decide together." },
              ...(steps
                ? [{ label: "Step-by-step instructions", body: steps }]
                : []),
              { label: "Consensus level", body: level },
            ],
          },
        ],
      },
    ],
  });
  const asTextOnly = (document: Record<string, unknown>) => ({
    sections: parsePublishedDocumentForCommunityRuleDisplay(document),
  });
  const printedLevels = (document: Record<string, unknown>, title: string) =>
    printedCard(document, title)
      .blocks?.filter(({ label }) => label === "Consensus level")
      .map(({ body }) => body);
  const levels = [0, ...Array.from({ length: 100 }, (_, index) => index + 1)];

  it.each([
    ["majority-rule", "Majority rule"],
    ["supermajority-rule", "Supermajority rule"],
    ["lazy-consensus", "Lazy consensus"],
  ])("keeps every level of %s and its words", (id, title) => {
    for (const consensusLevel of levels) {
      const finished = finish({
        title: "Tern Street Tool Library",
        selectedDecisionApproachIds: [id],
        decisionApproachDetailsById: {
          [id]: {
            corePrinciple: "We decide together.",
            applicableScope: [],
            selectedApplicableScope: [],
            stepByStepInstructions: "",
            objectionsDeadlocks: "",
            consensusLevel,
          },
        },
      });
      const reopened = edit(asTextOnly(finished));
      // Everyone and no number print the same line there.
      expect(reopened.decisionApproachDetailsById?.[id].consensusLevel).toBe(
        id === "lazy-consensus" && consensusLevel === 100 ? 0 : consensusLevel,
      );
      expect(reopened.customMethodCardFieldBlocksById).toBeUndefined();
      expect(printedLevels(finished, title)).toHaveLength(1);
      expect(printedCard(finish(reopened), title)).toEqual(
        printedCard(finished, title),
      );
    }
  });

  it.each([
    ["67%", 67],
    ["67", 67],
    ["No set share", 0],
  ])("reads the older line %s and keeps it", (line, level) => {
    const reopened = edit(decisionInText("Majority rule", line));
    expect(
      reopened.decisionApproachDetailsById?.["majority-rule"].consensusLevel,
    ).toBe(level);
    expect(printedLevels(finish(reopened), "Majority rule")).toEqual([line]);
  });

  it.each([
    ["weighted-voting", "Weighted voting"],
    [
      "token-votes-for-everyday-decisions",
      "Token votes for everyday decisions",
    ],
    ["token-votes-for-big-decisions", "Token votes for big decisions"],
  ])(
    "reads every level of %s back from its own line and the older one",
    (id, title) => {
      for (const level of [0, 51, 67, 72, 75, 100]) {
        const own = printedConsensusLevel(level, id)!;
        for (const line of [own, consensusSentence(level)]) {
          const reopened = edit(decisionInText(title, line));
          expect(
            reopened.decisionApproachDetailsById?.[id].consensusLevel,
            line,
          ).toBe(level);
          expect(printedLevels(finish(reopened), title)).toEqual([line]);
        }
      }
    },
  );

  it.each([
    "Every active member. Silence counts as consent.",
    "All of the members we ask. Saying nothing counts as a yes.",
  ])("reads this older line on Lazy consensus only: %s", (older) => {
    const lazy = edit(decisionInText("Lazy consensus", older));
    expect(
      lazy.decisionApproachDetailsById?.["lazy-consensus"].consensusLevel,
    ).toBe(0);
    expect(printedLevels(finish(lazy), "Lazy consensus")).toEqual([older]);
    const other = edit(decisionInText("Majority rule", older));
    expect(printedLevels(finish(other), "Majority rule")).toEqual([older]);
  });

  it.each([
    "Every active member. Silence counts as consent.",
    "All of the members we ask. Saying nothing counts as a yes.",
    "Every active member. Saying nothing counts as consent.",
  ])("keeps this line of Lazy consensus in saves and copies: %s", (line) => {
    const summary = "We lend tools to our neighbors.";
    const original = decisionInText("Lazy consensus", line);
    for (const stored of [
      original,
      stripCopiedRuleDocument(original),
      normalizePublishedDocumentForEdit(original),
    ]) {
      let document: Record<string, unknown> = stored;
      expect(printedLevels(document, "Lazy consensus")).toEqual([line]);
      for (let save = 0; save < 2; save++) {
        const saved = finish(edit(document));
        expect(printedLevels(saved, "Lazy consensus")).toEqual([line]);
        expect(
          publishedRuleSaveIsEdit(
            { summary, document },
            { title: "Tern Street Tool Library", summary, document: saved },
          ),
        ).toBe(false);
        document = saved;
      }
    }
  });

  const LINES_WITHOUT_A_LEVEL = [
    "Three quarters of the active members who vote",
    "At least three quarters of those who vote",
    "Our supermajority share",
  ];

  it.each(LINES_WITHOUT_A_LEVEL)(
    "stores no level for a card that never had one: %s",
    (line) => {
      const reopened = edit(
        decisionInText(
          "Supermajority rule",
          line,
          "It passes with three quarters of the votes.",
        ),
      );
      expect(
        reopened.decisionApproachDetailsById?.["supermajority-rule"],
      ).not.toHaveProperty("consensusLevel");
      expect(reopened.customMethodCardFieldBlocksById).toBeUndefined();
      expect(printedLevels(finish(reopened), "Supermajority rule")).toEqual([
        line,
      ]);
    },
  );

  it.each(LINES_WITHOUT_A_LEVEL)(
    "keeps that line where the steps do not name the share: %s",
    (line) => {
      const finished = finish(
        edit(decisionInText("Supermajority rule", line, "We count hands.")),
      );
      expect(printedLevels(finished, "Supermajority rule")).toEqual([line]);
      expect(finish(edit(finished))).toEqual(finished);
    },
  );

  it.each([
    ["Majority rule", "Two thirds, or everyone if it is about money"],
    ["Majority rule", "At least 67 percent of the active members who vote"],
    ["Majority rule", "At least two thirds of the active members who vote."],
    ["Majority rule", "150%"],
    // The other card's sentence means something else here.
    [
      "Majority rule",
      "At least two thirds of the members we ask. Saying nothing counts as a yes.",
    ],
    ["Lazy consensus", "At least two thirds of the active members who vote"],
    ["Lazy consensus", "Nobody objects within three days"],
    ["Supermajority rule", "Four out of five of us"],
    ["How the garden decides", "Four out of five of us"],
  ])("keeps a level written by hand on %s: %s", (title, words) => {
    const reopened = edit(decisionInText(title, words));
    const [details] = Object.values(reopened.decisionApproachDetailsById ?? {});
    expect(details).not.toHaveProperty("consensusLevel");
    expect(
      customMethodCardFieldBlocksByIdSchema.parse(
        reopened.customMethodCardFieldBlocksById,
      ),
    ).toEqual(reopened.customMethodCardFieldBlocksById);

    const finished = finish(reopened);
    expect(printedLevels(finished, title)).toEqual([words]);
    expect(finish(edit(finished))).toEqual(finished);
    expect(printedCard(finish(edit(asTextOnly(finished))), title)).toEqual(
      printedCard(finished, title),
    );
  });

  it("keeps both kinds of level in the copy that Duplicate stores", () => {
    for (const words of [
      "At least two thirds of the active members who vote",
      "Four out of five of us",
    ]) {
      const copy = normalizePublishedDocumentForEdit(
        decisionInText("Majority rule", words),
      );
      expect(printedLevels(copy, "Majority rule")).toEqual([words]);
      expect(printedLevels(finish(edit(copy)), "Majority rule")).toEqual([
        words,
      ]);
    }
  });
});

describe("the words above the parts of a card stored only as text", () => {
  const own = "How the garden decides";
  const inText = (
    title: string,
    body: string,
    blocks: Array<{ label: string; body: string }> = [],
  ) => ({
    sections: [
      {
        categoryName: "Decision-making",
        entries: [{ title, body, blocks }],
      },
    ],
  });
  const principle = { label: "Core principle", body: "We decide together." };
  const added = { label: "In the rain", body: "We meet in the porch." };
  const long = "We ask everyone before we dig. ".repeat(30).trim();

  it.each([
    ["alone on a library card", "Majority rule", long, []],
    ["alone on an own card", own, long, []],
    [
      "short, above a library card's part",
      "Majority rule",
      "We vote.",
      [principle],
    ],
    ["short, above an own card's part", own, "We vote.", [principle]],
    ["short, above an added part", own, "We vote.", [added]],
    ["long, above an added part", own, long, [added]],
    ["long, above a library card's added part", "Majority rule", long, [added]],
  ])("stay first and get no heading: %s", (_name, title, words, blocks) => {
    const finished = finish(edit(inText(title, words, blocks)));
    const { body, blocks: printed = [] } = printedCard(finished, title);
    expect([...(body ? [{ label: "", body }] : []), ...printed]).toEqual([
      { label: "", body: words },
      ...blocks,
    ]);
    expect(finish(edit(finished))).toEqual(finished);
  });

  it("go in the first part when they are too long to stand above it", () => {
    const { body, blocks } = printedCard(
      finish(edit(inText("Majority rule", long, [principle]))),
      "Majority rule",
    );
    expect(body).toBe("");
    expect(blocks).toEqual([
      { ...principle, body: `${long}\n\n${principle.body}` },
    ]);
  });

  it.each([
    [
      "own summary",
      "Majority rule",
      methodSupportTextFor("decisionApproaches", "majority-rule"),
    ],
    ["earlier summary", "On-site lead", earlier.onSiteLeadSummary],
  ])("are printed also when they are the library's %s", (_, title, summary) => {
    const finished = finish(edit(inText(title, summary, [principle])));
    expect(JSON.stringify(printedCard(finished, title))).toContain(summary);
  });

  it("can be changed without losing a word", () => {
    const reopened = edit(inText("Majority rule", long));
    const [opening] =
      reopened.customMethodCardFieldBlocksById!["majority-rule"];
    const words = `${long} ${long}`;
    const draft: Partial<CreateFlowState> = {
      ...reopened,
      customMethodCardFieldBlocksById: {
        "majority-rule": [
          { ...opening, placeholderText: words } as typeof opening,
        ],
      },
    };
    const changed = createFlowStateSchema.parse(
      JSON.parse(JSON.stringify(draft)),
    ) as CreateFlowState;
    expect(printedCard(finish(changed), "Majority rule").blocks).toEqual([
      { label: "", body: words },
    ]);
  });
});

describe("what a value means", () => {
  it("keeps its paragraphs apart from the signals", () => {
    const words = {
      meaning: "We check in.\n\nWe ask twice.",
      signals: "Nobody called.\n\nNobody came.",
    };
    const finished = finish({
      title: "Tern Street Tool Library",
      selectedCoreValueIds: ["ecology"],
      coreValuesChipsSnapshot: [
        { id: "ecology", label: "Ecology", state: "selected" },
      ],
      coreValueDetailsByChipId: { ecology: words },
    });
    const reopened = edit({
      sections: parsePublishedDocumentForCommunityRuleDisplay(finished),
    });
    expect(Object.values(reopened.coreValueDetailsByChipId ?? {})).toEqual([
      words,
    ]);
  });
});

describe("an own agreement with a name and one untitled text", () => {
  const id = "550e8400-e29b-41d4-a716-446655440000";
  const state: CreateFlowState = {
    title: "Tern Street Tool Library",
    selectedCommunicationMethodIds: [id],
    customMethodCardMetaById: { [id]: { label: "Rota", supportText: "" } },
    customMethodCardFieldBlocksById: {
      [id]: [
        {
          kind: "text",
          id: "one",
          blockTitle: "",
          placeholderText: "Two people water on Mondays.",
        },
      ],
    },
  };

  it("prints the text and brings it back for editing", () => {
    const document = finish(state);
    expect(printedCard(document, "Rota").blocks).toEqual([
      { label: "", body: "Two people water on Mondays." },
    ]);
    expect(edit(document)).toMatchObject({
      selectedCommunicationMethodIds: [id],
      customMethodCardMetaById: state.customMethodCardMetaById,
      customMethodCardFieldBlocksById: state.customMethodCardFieldBlocksById,
    });
  });
});

describe("a decision card saved from its dialog", () => {
  const base: CreateFlowState = { title: "Tern Street Tool Library" };
  const open = (state: CreateFlowState) =>
    openMethodCardWorkingCopy(state, "decisionApproaches", "lazy-consensus");
  const save = (words: Record<string, unknown>) => {
    const card = open(base);
    const document = finish({
      ...base,
      ...commitMethodCard(base, {
        ...card,
        details: { ...card.details, ...words } as MethodCardDetails,
      }),
    });
    return { document, card: open(edit(document) as CreateFlowState) };
  };
  const printed = (document: Record<string, unknown>, label: string) =>
    printedCard(document, "Lazy consensus").blocks?.find(
      (block) => block.label === label,
    )?.body;

  it.each([0, 51, 67, 72, 75, 100])(
    "keeps a consensus level of %i",
    (consensusLevel) => {
      const { document, card } = save({ consensusLevel });
      expect(methodCardConsensusLevel(card)).toBe(consensusLevel || 100);
      expect(printed(document, "Consensus level")).toBe(
        consensusLevel === 0 || consensusLevel === 100
          ? "Every active member. Saying nothing counts as consent."
          : consensusSentence(consensusLevel, true),
      );
    },
  );

  it.each<[string[]]>([
    [["Projects"]],
    [["Emergencies"]],
    [["Big decisions", "Large tool purchases"]],
    [["Changing the Rule", "Money"]],
    [[]],
  ])("prints and ticks exactly %j as its scope", (selectedApplicableScope) => {
    const { document, card } = save({ selectedApplicableScope });
    expect(card.details).toMatchObject({ selectedApplicableScope });
    expect(
      (printed(document, "Applicable scope") ?? "")
        .split("\n")
        .filter(Boolean)
        .sort(),
    ).toEqual([...selectedApplicableScope].sort());
  });
});

describe("the share in the steps of a finished Rule opened again", () => {
  const base: CreateFlowState = { title: "Tern Street Tool Library" };
  const open = (state: CreateFlowState, cardId: string) =>
    openMethodCardWorkingCopy(state, "decisionApproaches", cardId);
  const stepsOf = (card: { details: MethodCardDetails }) =>
    (card.details as { stepByStepInstructions: string }).stepByStepInstructions;
  const libraryLevel = (cardId: string) =>
    methodCardConsensusLevel(open(base, cardId)) ?? 0;

  /** The steps after a card saved at three quarters is published and reopened. */
  const reopenedSteps = (
    cardId: string,
    change: (_steps: string) => string = (steps) => steps,
  ) => {
    const card = open(base, cardId);
    const document = finish({
      ...base,
      ...commitMethodCard(base, {
        ...card,
        details: {
          ...card.details,
          consensusLevel: 75,
          stepByStepInstructions: change(
            decisionStepsWithShare(
              cardId,
              stepsOf(card),
              libraryLevel(cardId),
              75,
            ),
          ),
        } as MethodCardDetails,
      }),
    });
    const reopened = open(edit(document) as CreateFlowState, cardId);
    expect(methodCardConsensusLevel(reopened)).toBe(75);
    return stepsOf(reopened);
  };

  const CARDS = [
    [
      "weighted-voting",
      "It passes with at least three quarters of the weight cast, if holders",
      "It passes with at least 60 percent of the weight cast, if holders",
      "closing the group needs at least three quarters of the weight cast and of the members who vote, counted one each.",
    ],
    [
      "petition-and-referendum",
      "It passes with at least three quarters of the votes cast, or",
      "It passes with at least 60 percent of the votes cast, or",
      "with at least three quarters of the active members who vote if it changes this Rule.",
    ],
  ] as const;

  it.each(CARDS)(
    "moves only the sentence it belongs to in %s",
    (cardId, own, moved, other) => {
      const steps = reopenedSteps(cardId);
      expect(steps).toContain(own);
      expect(steps).toContain(other);
      expect(decisionStepsWithShare(cardId, steps, 75, 60)).toBe(
        steps.replace(own, moved),
      );
    },
  );

  it.each(CARDS)(
    "leaves a reworded sentence alone in %s",
    (cardId, own, _moved, other) => {
      const reworded = "Three quarters of us say yes and it passes, if holders";
      const steps = reopenedSteps(cardId, (text) =>
        text.replace(own, reworded),
      );
      expect(steps).toContain(reworded);
      expect(steps).toContain(other);
      expect(decisionStepsWithShare(cardId, steps, 75, 60)).toBe(steps);
    },
  );

  describe("on a card with one question", () => {
    const own = "at least three quarters of the votes cast";
    const edited = `As a rule, a motion passes with ${own}, and the chair votes last.`;
    const reword = (sentence: string) => (text: string) =>
      text.replace(/A motion passes with [^.]+\./, sentence);

    it("follows the picker in a lightly edited sentence and keeps the edit", () => {
      const steps = reopenedSteps("formal-motions", reword(edited));
      expect(steps).toContain(edited);
      expect(decisionStepsWithShare("formal-motions", steps, 75, 60)).toBe(
        steps.replace(own, "at least 60 percent of the votes cast"),
      );
    });

    it("stays when the steps name the old share twice", () => {
      const steps = reopenedSteps(
        "formal-motions",
        reword(`${edited} Changing this Rule needs three quarters of us.`),
      );
      expect(steps).toContain("needs three quarters of us.");
      expect(decisionStepsWithShare("formal-motions", steps, 75, 60)).toBe(
        steps,
      );
    });
  });

  it("moves in a copy that holds a card as it was printed", () => {
    const picked = ["majority-rule", "changing-this-rule"].reduce(
      (state, cardId): CreateFlowState => ({
        ...state,
        ...commitMethodCard(state, open(state, cardId)),
      }),
      base,
    );
    const copy = edit(withoutLibraryWordingRecord(finish(picked)));
    const steps = stepsOf(open(copy as CreateFlowState, "changing-this-rule"));
    const printed =
      "decided as a decision of the whole group, and these fifteen days count as that method’s notice and deadline. The vote needs at least three quarters of";
    expect(steps).toContain(printed);
    expect(decisionStepsWithShare("changing-this-rule", steps, 75, 60)).toBe(
      steps.replace(printed, printed.replace("three quarters", "60 percent")),
    );
  });
});

describe("the summary of a library card", () => {
  const base: CreateFlowState = { title: "Tern Street Tool Library" };

  it.each<[MethodFacetGroupKey, string, string]>([
    ["communication", "signal", "Signal"],
    ["communication", "signal", "Our phone tree"],
    ["membership", "orientation", "Orientation"],
    ["decisionApproaches", "weighted-voting", "Weighted voting"],
    ["conflictManagement", "mediation", "Mediation"],
  ])("is not printed once emptied in %s: %s named %s", (group, id, name) => {
    const save = (state: CreateFlowState, change = {}) =>
      finish({
        ...state,
        ...commitMethodCard(state, {
          ...openMethodCardWorkingCopy(state, group, id),
          ...change,
        }),
      });
    const document = save(base, { name, summary: "" });
    expect(printedCard(document, name).body).toBe("");

    const again = save(edit(document) as CreateFlowState);
    expect(printedCard(again, name).body).toBe("");
  });
});
