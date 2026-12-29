import { describe, expect, it } from "vitest";
import decisionApproaches from "../../messages/en/create/customRule/decisionApproaches.json";
import { decisionApproachPresetFor } from "../../lib/create/finalReviewChipPresets";
import {
  communityRuleEntryFromMethodChip,
  sectionFromDecision,
  withoutUnpublishedDecisionConsensus,
  withPrintedLevelLine,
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

  it.each<[string, string, number, string]>([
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
        sections: withPrintedLevelLine(id, {
          corePrinciple: "We decide together.",
          applicableScope: [],
          selectedApplicableScope: [],
          stepByStepInstructions: "Post a deadline.",
          consensusLevel,
          objectionsDeadlocks: "Any member can block.",
        }),
      },
    ]);
    expect(section?.entries[0]?.blocks ?? []).toContainEqual({
      label: "Consensus level",
      body,
    });
  });

  it.each([
    [0, "Every active member. Silence counts as consent."],
    [undefined, "Every active member. Silence counts as consent."],
    [100, "All of the members we ask. Saying nothing counts as a yes."],
  ])(
    "prints what a Rule saved without its line always printed, for lazy consensus at %s",
    (consensusLevel, body) => {
      const section = sectionFromDecision([
        {
          id: "lazy-consensus",
          label: "Lazy consensus",
          sections: {
            corePrinciple: "",
            applicableScope: [],
            selectedApplicableScope: [],
            stepByStepInstructions: "Post a deadline.",
            consensusLevel,
            objectionsDeadlocks: "",
          },
        },
      ]);
      expect(section?.entries[0]?.blocks).toContainEqual({
        label: "Consensus level",
        body,
      });
    },
  );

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

  describe("on the cards that store no level", () => {
    const consensusLine = (id: string, stepByStepInstructions: string) =>
      sectionFromDecision([
        {
          id,
          label: id,
          sections: withPrintedLevelLine(id, {
            corePrinciple: "We agree first.",
            applicableScope: [],
            selectedApplicableScope: [],
            stepByStepInstructions,
            objectionsDeadlocks: "",
          }),
        },
      ])?.entries[0]?.blocks?.find((b) => b.label === "Consensus level")?.body;
    const LINE = "Three quarters of the active members who vote";
    const CARDS = [
      "modified-consensus",
      "emergency-decisions",
      "changing-this-rule",
      "supermajority-rule",
      "closing-the-group",
    ];
    const libraryMethods: Array<{
      id: string;
      sections: { stepByStepInstructions: string };
      finishedSections?: { stepByStepInstructions: Record<string, string> };
    }> = decisionApproaches.methods;

    it("prints the line in every ending whose steps name the share", () => {
      const lines = libraryMethods
        .filter(({ id }) => CARDS.includes(id))
        .flatMap(({ id, sections, finishedSections }) =>
          Object.entries(
            finishedSections?.stepByStepInstructions ?? {
              library: sections.stepByStepInstructions,
            },
          ).map(([ending, steps]) => [id, ending, consensusLine(id, steps)]),
        );
      expect(lines).toHaveLength(8);
      expect(lines).toEqual(
        expect.arrayContaining([
          ["modified-consensus", "library", LINE],
          ["emergency-decisions", "library", LINE],
          ["changing-this-rule", "noMethod", undefined],
          ["changing-this-rule", "vote", LINE],
          ["changing-this-rule", "noVote", undefined],
          ["changing-this-rule", "either", LINE],
          ["supermajority-rule", "library", LINE],
          ["closing-the-group", "library", LINE],
        ]),
      );
    });

    it.each([
      ["the older wording", "It needs at least our supermajority share.", LINE],
      ["a number", "It passes with 75% of the votes.", LINE],
      ["another share", "It passes with two thirds of the votes.", undefined],
      ["no vote", "Post a deadline.", undefined],
      ["nothing", "", undefined],
    ])("reads %s in the steps", (_name, steps, line) => {
      for (const id of CARDS) expect(consensusLine(id, steps), id).toBe(line);
    });

    it("prints no line on any other card, whatever its steps say", () => {
      const steps = decisionApproachPresetFor(CARDS[0]).stepByStepInstructions;
      for (const id of [
        "majority-rule",
        "00000000-0000-4000-8000-000000000003",
      ]) {
        expect(consensusLine(id, steps), id).toBeUndefined();
      }
    });
  });
});
