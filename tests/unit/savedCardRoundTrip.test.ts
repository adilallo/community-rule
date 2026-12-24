import { describe, expect, it } from "vitest";
import type { CreateFlowState } from "../../app/(app)/create/types";
import { buildPublishPayload } from "../../lib/create/buildPublishPayload";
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
});
