import { describe, expect, it } from "vitest";
import {
  createFlowStateForEditingPublishedRule,
  createFlowStateMatchesPublishedRule,
  publishedRuleEditWouldReplaceDraft,
  publishedRuleWasMadeFrom,
} from "../../lib/create/beginEditingPublishedRule";
import { buildPublishPayload } from "../../lib/create/buildPublishPayload";
import {
  decisionApproachPresetFor,
  membershipPresetFor,
} from "../../lib/create/finalReviewChipPresets";
import type { StoredLastPublishedRule } from "../../lib/create/lastPublishedRule";
import type { CreateFlowState } from "../../app/(app)/create/types";
import earlier from "../fixtures/earlierLibraryWords.json";

const published: StoredLastPublishedRule = {
  id: "rule-qa",
  title: "QA Tenants Union",
  summary: "How we share the building.",
  document: {
    coreValues: [
      {
        chipId: "accountability",
        label: "Accountability",
        meaning: "We say what we will do.",
        signals: "",
      },
    ],
    methodSelections: {
      communication: [
        {
          id: "signal",
          label: "Signal",
          sections: {
            corePrinciple: "We write it down.",
            logisticsAdmin: "A shared thread.",
            codeOfConduct: "No pile-ons.",
          },
        },
      ],
    },
  },
};

describe("publishedRuleEditWouldReplaceDraft", () => {
  it("is false when there is no draft", () => {
    expect(publishedRuleEditWouldReplaceDraft({}, published)).toBe(false);
  });

  it("is false when a page was opened but nothing was answered", () => {
    const state: CreateFlowState = {
      currentStep: "core-values",
      title: "",
      coreValuesChipsSnapshot: [
        { id: "1", label: "Accessibility", state: "unselected" },
      ],
    };
    expect(publishedRuleEditWouldReplaceDraft(state, published)).toBe(false);
  });

  it("is false when the draft is already this finished Rule", () => {
    const state = createFlowStateForEditingPublishedRule(published);
    expect(publishedRuleEditWouldReplaceDraft(state, published)).toBe(false);
    expect(createFlowStateMatchesPublishedRule(state, published)).toBe(true);
  });

  it("is false after pages of the edit were opened and nothing was changed", () => {
    const rule: StoredLastPublishedRule = {
      ...published,
      document: {
        ...published.document,
        communityAvatarUrl: "/api/uploads/logo",
        communityLocation: "Boulder",
      },
    };
    const loaded = createFlowStateForEditingPublishedRule(rule);
    expect(loaded.communityAvatarUrl).toBe("/api/uploads/logo");
    const looked: CreateFlowState = {
      ...loaded,
      currentStep: "core-values",
      methodSectionsPinCommitted: { communication: true },
      coreValuesChipsSnapshot: [
        { id: "1", label: "Accessibility", state: "unselected" },
        ...(loaded.coreValuesChipsSnapshot ?? []),
      ],
      communityStructureChipSnapshots: {
        scale: [{ id: "1", label: "Local", state: "unselected" }],
      },
      stakeholderEmails: [],
      communityLocation: "",
    };
    expect(publishedRuleEditWouldReplaceDraft(looked, rule)).toBe(false);
  });

  it("takes a missing and an empty logo as the same", () => {
    const loaded = createFlowStateForEditingPublishedRule(published);
    expect(
      publishedRuleEditWouldReplaceDraft(
        { ...loaded, communityAvatarUrl: "" },
        published,
      ),
    ).toBe(false);
  });

  it.each<[string, CreateFlowState]>([
    ["the logo", { communityAvatarUrl: "/api/uploads/logo" }],
    [
      "the name of a value",
      {
        coreValuesChipsSnapshot: [
          { id: "accountability", label: "Owning up", state: "selected" },
        ],
      },
    ],
    ["a section", { sections: [{ categoryName: "Values", entries: [] }] }],
    ["the community type", { selectedOrganizationTypeIds: ["1"] }],
    ["the size", { selectedCommunitySizeIds: ["1"] }],
    ["the scale", { selectedScaleIds: ["1"] }],
    ["the maturity", { selectedMaturityIds: ["1"] }],
    ["the place", { communityLocation: "Boulder" }],
    ["people to invite", { stakeholderEmails: ["bo@example.org"] }],
  ])("is true when only %s differs", (_what, change) => {
    const loaded = createFlowStateForEditingPublishedRule(published);
    expect(
      publishedRuleEditWouldReplaceDraft({ ...loaded, ...change }, published),
    ).toBe(true);
  });

  it("is true when the draft is a different community", () => {
    const state: CreateFlowState = {
      title: "The CommunityRule Project",
      selectedCoreValueIds: ["solidarity"],
      selectedCommunicationMethodIds: ["loomio"],
    };
    expect(publishedRuleEditWouldReplaceDraft(state, published)).toBe(true);
  });

  it("is true when the draft is already marked as an edit of another Rule", () => {
    const state: CreateFlowState = {
      ...createFlowStateForEditingPublishedRule(published),
      editingPublishedRuleId: "some-other-rule",
    };
    expect(publishedRuleEditWouldReplaceDraft(state, published)).toBe(true);
  });

  it("is true when the same cards have different description, details, or field blocks", () => {
    const loaded = createFlowStateForEditingPublishedRule(published);

    const rewrittenContext: CreateFlowState = {
      ...loaded,
      communityContext: "A different description.",
      summary: "A different description.",
    };
    expect(
      createFlowStateMatchesPublishedRule(rewrittenContext, published),
    ).toBe(false);
    expect(
      publishedRuleEditWouldReplaceDraft(rewrittenContext, published),
    ).toBe(true);

    const rewrittenMeaning: CreateFlowState = {
      ...loaded,
      coreValueDetailsByChipId: {
        accountability: {
          meaning: "We changed what this means.",
          signals: "",
        },
      },
    };
    expect(
      publishedRuleEditWouldReplaceDraft(rewrittenMeaning, published),
    ).toBe(true);

    const rewrittenMethod: CreateFlowState = {
      ...loaded,
      communicationMethodDetailsById: {
        signal: {
          corePrinciple: "We say it out loud.",
          logisticsAdmin: "A shared thread.",
          codeOfConduct: "No pile-ons.",
        },
      },
    };
    expect(publishedRuleEditWouldReplaceDraft(rewrittenMethod, published)).toBe(
      true,
    );

    const rewrittenBlocks: CreateFlowState = {
      ...loaded,
      customMethodCardFieldBlocksById: {
        signal: [
          {
            kind: "text",
            id: "notes",
            blockTitle: "Notes",
            placeholderText: "What changed",
          },
        ],
      },
    };
    expect(publishedRuleEditWouldReplaceDraft(rewrittenBlocks, published)).toBe(
      true,
    );
  });
});

describe("createFlowStateForEditingPublishedRule", () => {
  it("loads the finished Rule's own name and cards, not leftover draft fields", () => {
    const state = createFlowStateForEditingPublishedRule(published);
    expect(state.title).toBe("QA Tenants Union");
    expect(state.editingPublishedRuleId).toBe("rule-qa");
    expect(state.selectedCommunicationMethodIds).toEqual(["signal"]);
    expect(state.selectedOrganizationTypeIds).toBeUndefined();
    expect(state.communityAvatarUrl).toBeUndefined();
    expect(state.sections).toEqual([]);
  });
});

describe("publishedRuleWasMadeFrom", () => {
  // Only a draft with this section stores the printed line in its Rule.
  const draftWith = (id: string, title: string): CreateFlowState => ({
    title: "Tern Street Tool Library",
    sections: [
      { categoryName: "Decision-making", entries: [{ title, body: "" }] },
    ],
    selectedDecisionApproachIds: [id],
    decisionApproachDetailsById: { [id]: decisionApproachPresetFor(id) },
  });
  const finishedWithLine = (
    draft: CreateFlowState,
    today: string,
    line: string,
  ): StoredLastPublishedRule => {
    const made = buildPublishPayload(draft);
    if (!made.ok) throw new Error("not a finished draft");
    const document = JSON.stringify(made.document);
    expect(document).toContain(`"body":"${today}"`);
    return {
      id: "rule-1",
      title: made.title,
      summary: null,
      document: JSON.parse(
        document.replaceAll(`"body":"${today}"`, `"body":"${line}"`),
      ),
    };
  };

  it.each([
    ["Three quarters of the active members who vote", true],
    ["At least three quarters of those who vote", true],
    ["Our supermajority share", true],
    ["Four out of five of us", false],
  ])("with the level printed as %s is %s", (line, same) => {
    const draft = draftWith("supermajority-rule", "Supermajority rule");
    const rule = finishedWithLine(
      draft,
      "Three quarters of the active members who vote",
      line,
    );
    expect(publishedRuleWasMadeFrom(draft, rule)).toBe(same);
  });

  it.each([
    [
      "lazy-consensus",
      "Lazy consensus",
      "Every active member. Saying nothing counts as consent.",
      "Every active member. Silence counts as consent.",
      "At least two thirds of the members we ask. Saying nothing counts as a yes.",
    ],
    [
      "weighted-voting",
      "Weighted voting",
      "More than half of the weight cast",
      "More than half of the active members who vote",
      "At least two thirds of the active members who vote",
    ],
    [
      "token-votes-for-everyday-decisions",
      "Token votes for everyday decisions",
      "More than half of the votes cast",
      "More than half of the active members who vote",
      "At least two thirds of the votes cast",
    ],
    [
      "token-votes-for-big-decisions",
      "Token votes for big decisions",
      "At least two thirds of the token votes cast and more than half of the members who vote",
      "At least two thirds of the active members who vote",
      "At least three quarters of the token votes cast and more than half of the members who vote",
    ],
  ])(
    "knows the older line of %s, but not another level",
    (id, title, today, older, otherLevel) => {
      const draft = draftWith(id, title);
      const matches = (line: string) =>
        publishedRuleWasMadeFrom(draft, finishedWithLine(draft, today, line));
      expect(matches(today)).toBe(true);
      expect(matches(older)).toBe(true);
      expect(matches(otherLevel)).toBe(false);
    },
  );
});

describe("a draft with the library's earlier words and its finished Rule", () => {
  const draft: CreateFlowState = {
    title: "Tern Street Tool Library",
    selectedMembershipMethodIds: ["ending-a-membership"],
    selectedDecisionApproachIds: ["petition-and-referendum"],
    customMethodCardMetaById: {
      "ending-a-membership": {
        label: "Goodbyes",
        supportText: earlier.endingAMembershipSummary,
      },
    },
    membershipMethodDetailsById: {
      "ending-a-membership": membershipPresetFor("ending-a-membership"),
    },
    decisionApproachDetailsById: {
      "petition-and-referendum": {
        ...decisionApproachPresetFor("petition-and-referendum"),
        stepByStepInstructions: earlier.petitionSteps,
      },
    },
  };
  const made = buildPublishPayload(draft);
  if (!made.ok) throw new Error("not a finished draft");
  const rule: StoredLastPublishedRule = {
    id: "rule-1",
    title: made.title,
    summary: null,
    document: made.document,
  };
  const matches = (state: CreateFlowState) => [
    publishedRuleWasMadeFrom(state, rule),
    createFlowStateMatchesPublishedRule(state, rule),
    !publishedRuleEditWouldReplaceDraft(state, rule),
  ];

  it("are the same", () => {
    expect(matches(draft)).toEqual([true, true, true]);
    // Edit gives the reopened Rule a background color, and nothing else.
    const again = buildPublishPayload(
      createFlowStateForEditingPublishedRule(rule),
    );
    expect(again.ok && again.document).toEqual({
      ...rule.document,
      surfaceColor: expect.any(String),
    });
  });

  it.each<[string, CreateFlowState]>([
    [
      "the summary",
      {
        customMethodCardMetaById: {
          "ending-a-membership": {
            label: "Goodbyes",
            supportText: `${earlier.endingAMembershipSummary} Ours.`,
          },
        },
      },
    ],
    [
      "the name",
      {
        customMethodCardMetaById: {
          "ending-a-membership": {
            label: "Farewells",
            supportText: earlier.endingAMembershipSummary,
          },
        },
      },
    ],
    [
      "the steps",
      {
        decisionApproachDetailsById: {
          "petition-and-referendum": {
            ...draft.decisionApproachDetailsById!["petition-and-referendum"],
            stepByStepInstructions: `${earlier.petitionSteps} Ours.`,
          },
        },
      },
    ],
    [
      "the steps, now the library's of today",
      {
        decisionApproachDetailsById: {
          "petition-and-referendum": decisionApproachPresetFor(
            "petition-and-referendum",
          ),
        },
      },
    ],
  ])("differ once the community changed %s", (_part, change) => {
    expect(matches({ ...draft, ...change })).toEqual([false, false, false]);
  });
});
