import { describe, expect, it } from "vitest";
import type { CreateFlowState } from "../../app/(app)/create/types";
import templateChipsFile from "../../data/templates/templateChips.json";
import {
  buildAppliedTemplateCreateFlowState,
  communityAnswersFromState,
} from "../../lib/create/applyTemplatePrefill";
import { draftFromClosedRule } from "../../lib/create/draftFromClosedRule";
import {
  createFlowStateHasProgress,
  sameCreateFlowDraftSnapshot,
} from "../../lib/create/draftHydrationUtils";
import { answersVersion } from "../../lib/create/finishedAnswers";
import { mergeIntoAccountDraft } from "../../lib/create/mergeIntoAccountDraft";
import { isRuleStarted, withStartBehindIt } from "../../lib/create/startedRule";

const chips = (state: string) => [{ id: "one", label: "One", state }];

/** One of each kind of answer about the community. */
const COMMUNITY_ANSWERS: [string, CreateFlowState][] = [
  ["a name", { title: "Fern Street" }],
  ["a description", { communityContext: "We grow food." }],
  ["a place", { communityLocation: "York" }],
  ["an uploaded logo", { communityAvatarUrl: "/api/uploads/one" }],
  ["a logo of a guest", { communityAvatarFileName: "fern.png" }],
  ["a size", { selectedCommunitySizeIds: ["one"] }],
  ["a kind of group", { selectedOrganizationTypeIds: ["mutualAid"] }],
  ["a scale", { selectedScaleIds: ["local"] }],
  ["a stage", { selectedMaturityIds: ["new"] }],
  ["a ticked box", { setupTraits: { risky: true } }],
  [
    "a chip of their own",
    {
      communityStructureChipSnapshots: {
        organizationTypes: chips("selected"),
      } as CreateFlowState["communityStructureChipSnapshots"],
    },
  ],
  ["someone to invite", { stakeholderEmails: ["rosa@example.org"] }],
  ["a message to members", { inviteMessage: "Have a look." }],
];

const template = (slug: string, draft: CreateFlowState = {}) =>
  buildAppliedTemplateCreateFlowState({
    slug,
    body: { sections: [] },
    mode: "customize",
    identity: communityAnswersFromState(draft),
  });

describe("the first answer of a Rule", () => {
  it.each([
    ...COMMUNITY_ANSWERS,
    ["a value", { selectedCoreValueIds: ["ecology"] }],
    ["a card", { selectedDecisionApproachIds: ["lazy-consensus"] }],
  ])("%s is one", (_name, state) => {
    expect(isRuleStarted(state)).toBe(true);
  });

  it.each<[string, CreateFlowState]>([
    ["an empty page", {}],
    ["a step", { currentStep: "community-name" }],
    ["a color", { previewSurfaceColor: "hsl(174, 97%, 89%)" }],
    ["spaces", { title: "  " }],
    ["the address for a login link", { communitySaveEmail: "a@example.org" }],
    [
      "words of a value left from an earlier draft",
      {
        coreValueDetailsByChipId: { ecology: { meaning: "Soil", signals: "" } },
      },
    ],
    ["a finished Rule", { title: "Fern", editingPublishedRuleId: "rule-1" }],
  ])("%s is none", (_name, state) => {
    expect(isRuleStarted(state)).toBe(false);
  });

  it.each(Object.keys(templateChipsFile.templates))(
    "choosing the template %s is none, filling it in is",
    (slug) => {
      const chosen = template(slug);
      expect(createFlowStateHasProgress(chosen)).toBe(true);
      expect(isRuleStarted(chosen)).toBe(false);
      expect(isRuleStarted({ ...chosen, title: "F" })).toBe(true);
    },
  );

  it.each(COMMUNITY_ANSWERS)(
    "a template keeps %s, and that counts",
    (_name, state) => {
      expect(isRuleStarted(template("consensus", state))).toBe(true);
    },
  );
});

describe("the mark of a counted draft", () => {
  const counted: CreateFlowState = { title: "Fern", startCounted: true };

  it("is given to a stored draft with an answer, and to no other", () => {
    expect(withStartBehindIt({ title: "Fern" })).toEqual(counted);
    for (const draft of [
      {},
      template("consensus"),
      { title: "Fern", editingPublishedRuleId: "rule-1" },
    ]) {
      expect(withStartBehindIt(draft)).toBe(draft);
    }
  });

  it("is no answer, no progress and no difference between two drafts", () => {
    expect(createFlowStateHasProgress({ startCounted: true })).toBe(false);
    expect(sameCreateFlowDraftSnapshot(counted, { title: "Fern" })).toBe(true);
    expect(answersVersion(counted)).toBe(answersVersion({ title: "Fern" }));
  });

  it("goes along when a template is laid over the draft", () => {
    expect(template("consensus", counted).startCounted).toBe(true);
    expect(template("consensus")).not.toHaveProperty("startCounted");
  });

  it("stays when a draft and the account's become one", () => {
    const unmarked = { communityLocation: "York" };
    expect(mergeIntoAccountDraft(counted, unmarked).startCounted).toBe(true);
    expect(mergeIntoAccountDraft(unmarked, counted).startCounted).toBe(true);
  });

  it("is on a draft made from a finished Rule that is gone", () => {
    const edit = { title: "Fern", editingPublishedRuleId: "rule-1" };
    expect(draftFromClosedRule(edit, new Set())).toMatchObject(counted);
    expect(
      draftFromClosedRule(
        { ...edit, communityAvatarUrl: "/api/uploads/one" },
        new Set(["/api/uploads/one"]),
      ),
    ).toMatchObject(counted);
  });
});
