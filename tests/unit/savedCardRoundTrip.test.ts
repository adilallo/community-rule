import { describe, expect, it } from "vitest";
import type { CreateFlowState } from "../../app/(app)/create/types";
import { buildPublishPayload } from "../../lib/create/buildPublishPayload";
import { customMethodCardFieldBlocksByIdSchema } from "../../lib/create/customMethodCardFieldBlocks";
import { consensusSentence } from "../../lib/create/consensusShare";
import {
  commitMethodCard,
  methodCardConsensusLevel,
  openMethodCardWorkingCopy,
  type MethodCardDetails,
} from "../../lib/create/methodCardWorkingCopy";
import { normalizePublishedDocumentForEdit } from "../../lib/create/normalizePublishedDocumentForEdit";
import { createFlowStateFromPublishedRule } from "../../lib/create/publishedDocumentToCreateFlowState";
import { parsePublishedDocumentForCommunityRuleDisplay } from "../../lib/create/publishedDocumentToDisplaySections";
import { createFlowStateSchema } from "../../lib/server/validation/createFlowSchemas";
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

  it("finishes to the same Rule again when nothing was changed", () => {
    expect(finish(reopened)).toEqual(document);
  });
});

describe("a finished Rule on the page", () => {
  const document = finish(savedCardsState);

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
    expect(
      printedCard(finish(reopened), "Changing this Rule").blocks,
    ).toContainEqual({
      label: "Core principle",
      body: "We change it at the yearly meeting.",
    });
  });

  const decisionInText = (title: string, level: string) => ({
    sections: [
      {
        categoryName: "Decision-making",
        entries: [
          {
            title,
            body: "",
            blocks: [
              { label: "Core principle", body: "We decide together." },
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
      expect(reopened.decisionApproachDetailsById?.[id].consensusLevel).toBe(
        consensusLevel,
      );
      expect(reopened.customMethodCardFieldBlocksById).toBeUndefined();
      expect(printedLevels(finished, title)).toHaveLength(1);
      expect(printedCard(finish(reopened), title)).toEqual(
        printedCard(finished, title),
      );
    }
  });

  it.each([
    ["67%", 67, "At least two thirds of the active members who vote"],
    ["67", 67, "At least two thirds of the active members who vote"],
    [
      "No set share",
      0,
      "No number set. It depends on how each decision is made.",
    ],
  ])("still reads the older line %s", (line, level, sentence) => {
    const reopened = edit(decisionInText("Majority rule", line));
    expect(
      reopened.decisionApproachDetailsById?.["majority-rule"].consensusLevel,
    ).toBe(level);
    expect(printedLevels(finish(reopened), "Majority rule")).toEqual([
      sentence,
    ]);
  });

  it.each([
    "At least three quarters of those who vote",
    "Our supermajority share",
  ])("stores no level for a card that never had one: %s", (line) => {
    const reopened = edit(decisionInText("Supermajority rule", line));
    expect(
      reopened.decisionApproachDetailsById?.["supermajority-rule"],
    ).not.toHaveProperty("consensusLevel");
    expect(reopened.customMethodCardFieldBlocksById).toBeUndefined();
    expect(printedLevels(finish(reopened), "Supermajority rule")).toEqual([
      "At least three quarters of those who vote",
    ]);
  });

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
      expect(methodCardConsensusLevel(card)).toBe(consensusLevel);
      expect(printed(document, "Consensus level")).toBe(
        consensusLevel === 0
          ? "Every active member. Silence counts as consent."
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
