import { describe, it, expect } from "vitest";
import type { CreateFlowState } from "../../app/(app)/create/types";
import { buildFinalReviewCategoryRowsDetailed } from "../../lib/create/buildFinalReviewCategories";
import { buildPublishPayload } from "../../lib/create/buildPublishPayload";
import type { PublishedMethodSelections } from "../../lib/create/buildPublishPayload";
import { membershipInvitePreview } from "../../lib/create/membershipInvitePreview";
import {
  compactCardIdsWithPicked,
  orderCardIdsLikeDeck,
  pickedCardIdsInDeckOrder,
} from "../../lib/create/methodCardDisplayOrder";
import { parsePublishedDocumentForCommunityRuleDisplay } from "../../lib/create/publishedDocumentToDisplaySections";
import {
  NAMED_ONLY_CARD,
  savedCardsInDeckOrder,
  savedCardsState,
} from "../fixtures/savedCards";

const SECTIONS = [
  "communication",
  "membership",
  "decisionApproaches",
  "conflictManagement",
] as const;

const REVIEW_NAMES = {
  values: "Values",
  communication: "Communication",
  membership: "Membership",
  decisions: "Decision-making",
  conflict: "Conflict management",
};

function publishedDocument(state: CreateFlowState): Record<string, unknown> {
  const result = buildPublishPayload(state);
  if (result.ok === false) throw new Error(result.error);
  return result.document;
}

describe("orderCardIdsLikeDeck", () => {
  it("lists cards by their place in the deck, whatever order they come in", () => {
    const picked = ["in-person-meetings", "how-we-run-meetings", "signal"];
    const inDeckOrder = ["signal", "how-we-run-meetings", "in-person-meetings"];
    expect(orderCardIdsLikeDeck("communication", picked)).toEqual(inDeckOrder);
    expect(orderCardIdsLikeDeck("communication", inDeckOrder)).toEqual(
      inDeckOrder,
    );
  });

  it("puts the community's own cards last, in the order given", () => {
    expect(
      orderCardIdsLikeDeck("communication", ["own-b", "signal", "own-a"]),
    ).toEqual(["signal", "own-b", "own-a"]);
  });

  it("leads with a template's cards in the template's own order", () => {
    expect(
      orderCardIdsLikeDeck(
        "decisionApproaches",
        [
          "do-ocracy",
          "modified-consensus",
          "consensus-decision-making",
          "when-to-ask-the-group",
        ],
        "consensus",
      ),
    ).toEqual([
      "when-to-ask-the-group",
      "consensus-decision-making",
      "modified-consensus",
      "do-ocracy",
    ]);
  });
});

describe("compactCardIdsWithPicked", () => {
  const compact = ["a", "b"];
  const ordered = ["a", "b", "c", "d"];

  it("keeps the recommended cards in place when one is picked", () => {
    expect(compactCardIdsWithPicked(compact, ordered, ["b"])).toEqual(compact);
  });

  it("adds a card picked from See all at the end", () => {
    expect(compactCardIdsWithPicked(compact, ordered, ["d", "c"])).toEqual([
      "a",
      "b",
      "c",
      "d",
    ]);
  });
});

describe("a saved draft whose picks are out of deck order", () => {
  it("leaves the saved ids as they were picked", () => {
    const before = structuredClone(savedCardsState);
    for (const section of SECTIONS) {
      pickedCardIdsInDeckOrder(savedCardsState, section);
    }
    expect(savedCardsState).toEqual(before);
  });

  it.each(SECTIONS)("lists %s in deck order in the finished Rule", (section) => {
    const selections = publishedDocument(savedCardsState)
      .methodSelections as PublishedMethodSelections;
    expect(selections[section]?.map((row) => row.id)).toEqual(
      savedCardsInDeckOrder[section],
    );
  });

  it("lists the same names in the same order on final review and the finished Rule", () => {
    const review = buildFinalReviewCategoryRowsDetailed(
      savedCardsState,
      REVIEW_NAMES,
    )
      .filter((row) => row.groupKey !== "coreValues")
      .map((row) => row.entries.map((entry) => entry.label));
    const document = publishedDocument(savedCardsState);
    const selections = document.methodSelections as PublishedMethodSelections;

    expect(review).toEqual(
      SECTIONS.map((section) => selections[section]?.map((row) => row.label)),
    );
    expect(
      parsePublishedDocumentForCommunityRuleDisplay(document)
        .filter((section) =>
          Object.values(REVIEW_NAMES).slice(1).includes(section.categoryName),
        )
        .map((section) => section.entries.map((entry) => entry.title)),
    ).toEqual(review);
  });

  it("invites members with the section's first card in deck order", () => {
    expect(savedCardsState.selectedMembershipMethodIds?.[0]).toBe(
      NAMED_ONLY_CARD,
    );
    expect(membershipInvitePreview(savedCardsState)?.title).toBe(
      "Open admission",
    );
  });

  it("keeps a template's own order in the finished Rule", () => {
    const selections = publishedDocument({
      title: "Tern Street Tool Library",
      pendingTemplateAction: { slug: "consensus", mode: "customize" },
      selectedCommunicationMethodIds: [
        "signal",
        "loomio",
        "in-person-meetings",
        "how-we-run-meetings",
      ],
    }).methodSelections as PublishedMethodSelections;
    expect(selections.communication?.map((row) => row.id)).toEqual([
      "how-we-run-meetings",
      "in-person-meetings",
      "loomio",
      "signal",
    ]);
  });
});
