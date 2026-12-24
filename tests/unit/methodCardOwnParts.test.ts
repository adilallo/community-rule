import { describe, expect, it } from "vitest";
import type {
  CreateFlowState,
  DecisionApproachDetailEntry,
} from "../../app/(app)/create/types";
import { buildPublishPayload } from "../../lib/create/buildPublishPayload";
import type { CustomMethodCardFieldBlock } from "../../lib/create/customMethodCardFieldBlocks";
import { parsePublishedDocumentForCommunityRuleDisplay } from "../../lib/create/publishedDocumentToDisplaySections";
import decisionApproaches from "../../messages/en/create/customRule/decisionApproaches.json";

const CARD = "consensus-decision-making";

const DETAILS: DecisionApproachDetailEntry = {
  corePrinciple: "We talk until nobody is left behind.",
  applicableScope: ["Money", "Our shed"],
  selectedApplicableScope: ["Our shed"],
  stepByStepInstructions: "Post it on the shed door.",
  consensusLevel: 80,
  objectionsDeadlocks: "We ask again on Sunday.",
};

const PRINTED = [
  ["Core principle", DETAILS.corePrinciple],
  ["Applicable scope", "Our shed"],
  ["Step-by-step instructions", DETAILS.stepByStepInstructions],
  ["Consensus level", "At least 80 percent of the active members who vote"],
  ["Objections and deadlocks", DETAILS.objectionsDeadlocks],
];

/** The second copy those steps saved. Their slider could not hold 0. */
function customizeCopies(details = DETAILS): CustomMethodCardFieldBlock[] {
  const headings = decisionApproaches.sectionHeadings;
  const text = (
    key: "corePrinciple" | "stepByStepInstructions" | "objectionsDeadlocks",
  ): CustomMethodCardFieldBlock => ({
    kind: "text",
    id: `facet-${key}`,
    blockTitle: headings[key],
    placeholderText: details[key],
  });
  return [
    text("corePrinciple"),
    {
      kind: "badges",
      id: "facet-applicableScope",
      blockTitle: headings.applicableScope,
      options: details.applicableScope,
    },
    text("stepByStepInstructions"),
    {
      kind: "proportion",
      id: "facet-consensusLevel",
      blockTitle: headings.consensusLevel,
      defaultPercent: Math.max(1, details.consensusLevel ?? 1),
    },
    text("objectionsDeadlocks"),
  ];
}

/** What the finished Rule prints under the card, as [part, words]. */
function printed(
  blocks: CustomMethodCardFieldBlock[],
  details = DETAILS,
  cardId = CARD,
) {
  const state: CreateFlowState = {
    title: "Tern Street Tool Library",
    summary: "We lend tools to our neighbors.",
    selectedDecisionApproachIds: [cardId],
    decisionApproachDetailsById: { [cardId]: details },
    ...(cardId === CARD
      ? {}
      : {
          customMethodCardMetaById: {
            [cardId]: { label: "Shed vote", supportText: "" },
          },
        }),
    customMethodCardFieldBlocksById: { [cardId]: blocks },
  };
  const result = buildPublishPayload(state);
  if (!result.ok) throw new Error("expected a Rule");
  const section = parsePublishedDocumentForCommunityRuleDisplay(
    result.document,
  ).find((entry) => entry.categoryName === "Decision-making");
  return section?.entries[0]?.blocks?.map((block) => [block.label, block.body]);
}

describe("a card changed through the old Customize steps", () => {
  it("prints each part once", () => {
    expect(printed(customizeCopies())).toEqual(PRINTED);
  });

  it("prints the newer words when the copy was edited later", () => {
    const blocks = customizeCopies().map((block) =>
      block.id === "facet-corePrinciple" && block.kind === "text"
        ? { ...block, placeholderText: "Nobody is outvoted." }
        : block.id === "facet-applicableScope" && block.kind === "badges"
          ? { ...block, options: ["Our shed", "The van"] }
          : block,
    );
    expect(printed(blocks)?.slice(0, 2)).toEqual([
      ["Core principle", "Nobody is outvoted."],
      ["Applicable scope", "Our shed\nThe van"],
    ]);
  });

  it("keeps the words when the copy was left empty", () => {
    const blocks = customizeCopies({ ...DETAILS, corePrinciple: "" });
    expect(printed(blocks)?.[0]).toEqual(PRINTED[0]);
  });

  it("prints a part the community renamed once, under its new name", () => {
    const blocks = customizeCopies().map((block) =>
      block.id === "facet-objectionsDeadlocks"
        ? { ...block, blockTitle: "When we are stuck" }
        : block,
    );
    expect(printed(blocks)).toEqual([
      ...PRINTED.slice(0, 4),
      ["When we are stuck", DETAILS.objectionsDeadlocks],
    ]);
  });

  it("does not turn a card with no number into 1%", () => {
    expect(
      printed(customizeCopies({ ...DETAILS, consensusLevel: 0 }))?.[3],
    ).toEqual([
      "Consensus level",
      "No number set. It depends on how each decision is made.",
    ]);
  });

  it("keeps the level of a copied card the community renamed", () => {
    expect(
      printed(
        customizeCopies(),
        DETAILS,
        "5e2d9a10-6b7c-4d8e-8f90-a1b2c3d4e5f6",
      ),
    ).toEqual(PRINTED);
  });
});

describe("a part added to a library decision card", () => {
  it("leaves the card's own consensus level in the finished Rule", () => {
    expect(
      printed([
        {
          kind: "proportion",
          id: "answering",
          blockTitle: "How many answer",
          defaultPercent: 60,
        },
      ]),
    ).toEqual([...PRINTED, ["How many answer", "60%"]]);
  });
});
