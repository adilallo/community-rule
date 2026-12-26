import { describe, expect, it } from "vitest";
import { decisionApproachPresetFor } from "../../lib/create/finalReviewChipPresets";
import {
  communityRuleEntryFromMethodChip,
  sectionFromDecision,
  withoutUnpublishedDecisionConsensus,
} from "../../lib/create/ruleSectionsFromMethodSelections";

const emptyDecisionSections = {
  corePrinciple: "",
  applicableScope: [] as string[],
  selectedApplicableScope: [] as string[],
  stepByStepInstructions: "",
  consensusLevel: 75,
  objectionsDeadlocks: "",
};

describe("withoutUnpublishedDecisionConsensus", () => {
  it("keeps catalog consensus when facet copy is present", () => {
    const next = withoutUnpublishedDecisionConsensus({
      corePrinciple: "Momentum.",
      consensusLevel: 100,
    });
    expect(next.consensusLevel).toBe(100);
  });

  it("drops seeded consensus on empty custom facet copy", () => {
    const next = withoutUnpublishedDecisionConsensus({ ...emptyDecisionSections });
    expect(next.consensusLevel).toBeUndefined();
  });

  it("drops keyed consensus when wizard field blocks exist", () => {
    const next = withoutUnpublishedDecisionConsensus(
      { corePrinciple: "Momentum.", consensusLevel: 75 },
      [
        {
          kind: "proportion",
          id: "p1",
          blockTitle: "Quorum",
          defaultPercent: 60,
        },
      ],
    );
    expect(next.consensusLevel).toBeUndefined();
  });
});

describe("communityRuleEntryFromMethodChip", () => {
  it("keeps a titled card when there are no words yet", () => {
    expect(
      communityRuleEntryFromMethodChip(
        "Signal",
        { corePrinciple: "" },
        { corePrinciple: "Core Principle" },
      ),
    ).toEqual({ title: "Signal", body: "" });
  });

  it("publishes supportText as body when there are no labeled blocks", () => {
    expect(
      communityRuleEntryFromMethodChip(
        "Our process",
        { corePrinciple: "" },
        { corePrinciple: "Core Principle" },
        { supportText: "  Members propose in the forum.  " },
      ),
    ).toEqual({
      title: "Our process",
      body: "Members propose in the forum.",
    });
  });

  it("keeps supportText alongside wizard blocks", () => {
    const entry = communityRuleEntryFromMethodChip(
      "Our process",
      { corePrinciple: "" },
      { corePrinciple: "Core Principle" },
      {
        supportText: "How we decide.",
        customFieldBlocks: [
          {
            kind: "text",
            id: "b1",
            blockTitle: "Notes",
            placeholderText: "Post in #governance.",
          },
        ],
      },
    );
    expect(entry).toEqual({
      title: "Our process",
      body: "How we decide.",
      blocks: [{ label: "Notes", body: "Post in #governance." }],
    });
  });
});

describe("sectionFromDecision", () => {
  it("omits seeded 75% and shows the policy description on a custom card", () => {
    const section = sectionFromDecision([
      {
        id: "00000000-0000-4000-8000-000000000001",
        label: "Forum proposals",
        supportText: "Anyone can start a thread; silence after a week is consent.",
        sections: { ...emptyDecisionSections },
      },
    ]);
    expect(section?.categoryName).toBe("Decision-making");
    expect(section?.entries).toEqual([
      {
        title: "Forum proposals",
        body: "Anyone can start a thread; silence after a week is consent.",
      },
    ]);
  });

  it.each<[string, string, number | undefined, string]>([
    [
      "a named share",
      "supermajority-rule",
      67,
      "At least two thirds of the active members who vote",
    ],
    [
      "a number between the named shares",
      "supermajority-rule",
      72,
      "At least 72 percent of the active members who vote",
    ],
    [
      "no number",
      "majority-rule",
      0,
      "No number set. It depends on how each decision is made.",
    ],
    ["half or less from the old slider", "majority-rule", 40, "40%"],
    [
      "a card that never had a number",
      "supermajority-rule",
      undefined,
      "Three quarters of the active members who vote",
    ],
    [
      "lazy consensus with a number",
      "lazy-consensus",
      67,
      "At least two thirds of the members we ask. Saying nothing counts as a yes.",
    ],
    [
      "lazy consensus without one",
      "lazy-consensus",
      0,
      "Every active member. Saying nothing counts as consent.",
    ],
    [
      "lazy consensus that never had one",
      "lazy-consensus",
      undefined,
      "Every active member. Saying nothing counts as consent.",
    ],
    [
      "lazy consensus with everyone",
      "lazy-consensus",
      100,
      "Every active member. Saying nothing counts as consent.",
    ],
    ["weight", "weighted-voting", 51, "More than half of the weight cast"],
    [
      "an everyday token vote",
      "token-votes-for-everyday-decisions",
      51,
      "More than half of the votes cast",
    ],
    [
      "a big token vote",
      "token-votes-for-big-decisions",
      67,
      "At least two thirds of the token votes cast and more than half of the members who vote",
    ],
    [
      "a big token vote moved by the community",
      "token-votes-for-big-decisions",
      80,
      "At least 80 percent of the token votes cast and more than half of the members who vote",
    ],
    ["weight at every vote", "weighted-voting", 100, "All of the weight cast"],
    [
      "an everyday token vote at every vote",
      "token-votes-for-everyday-decisions",
      100,
      "All of the votes cast",
    ],
    [
      "a big token vote at every vote",
      "token-votes-for-big-decisions",
      100,
      "All of the token votes cast and more than half of the members who vote",
    ],
    [
      "a token vote without a number",
      "token-votes-for-big-decisions",
      0,
      "No number set. It depends on how each decision is made.",
    ],
  ])("prints %s in words", (_name, id, consensusLevel, body) => {
    const section = sectionFromDecision([
      {
        id,
        label: "Our way to decide",
        sections: {
          corePrinciple: "We decide together.",
          applicableScope: [],
          selectedApplicableScope: [],
          stepByStepInstructions: "Post a deadline.",
          consensusLevel,
          objectionsDeadlocks: "Any member can block.",
        },
      },
    ]);
    expect(section?.entries[0]?.blocks ?? []).toContainEqual({
      label: "Consensus level",
      body,
    });
  });

  it("does not duplicate consensus when a wizard proportion block exists", () => {
    const section = sectionFromDecision(
      [
        {
          id: "00000000-0000-4000-8000-000000000002",
          label: "Custom vote",
          supportText: "We vote in person.",
          sections: {
            ...emptyDecisionSections,
            consensusLevel: 75,
          },
        },
      ],
      {
        "00000000-0000-4000-8000-000000000002": [
          {
            kind: "proportion",
            id: "q",
            blockTitle: "Quorum",
            defaultPercent: 60,
          },
        ],
      },
    );
    const blocks = section?.entries[0]?.blocks ?? [];
    expect(blocks).toEqual([{ label: "Quorum", body: "60%" }]);
    expect(section?.entries[0]?.body).toBe("We vote in person.");
  });

  it("names three quarters only on cards whose steps ask for it", () => {
    const written = {
      corePrinciple: "We agree first.",
      applicableScope: [],
      selectedApplicableScope: [],
      stepByStepInstructions: "",
      objectionsDeadlocks: "",
    };
    const consensusLine = (id: string) =>
      sectionFromDecision([
        { id, label: id, sections: written },
      ])?.entries[0]?.blocks?.find((b) => b.label === "Consensus level")?.body;

    for (const id of [
      "modified-consensus",
      "emergency-decisions",
      "changing-this-rule",
      "supermajority-rule",
      "closing-the-group",
    ]) {
      expect(consensusLine(id), id).toBe(
        "Three quarters of the active members who vote",
      );
      expect(
        decisionApproachPresetFor(id).stepByStepInstructions,
        id,
      ).toContain("at least three quarters of the active members who vote");
    }
    expect(consensusLine("majority-rule")).toBeUndefined();
    expect(
      consensusLine("00000000-0000-4000-8000-000000000003"),
    ).toBeUndefined();
  });
});
