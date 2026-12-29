import { describe, expect, it } from "vitest";
import type { CreateFlowState } from "../../app/(app)/create/types";
import { isFinalReviewContinueBlocked } from "../../app/(app)/create/utils/createFlowFooterLabels";
import { buildPublishPayload } from "../../lib/create/buildPublishPayload";
import { parsePublishedDocumentForCommunityRuleDisplay } from "../../lib/create/publishedDocumentToDisplaySections";
import { createFlowStateFromPublishedRule } from "../../lib/create/publishedDocumentToCreateFlowState";
import { exportStoredRuleAsMarkdown } from "../../lib/create/ruleExport";
import { methodSupportTextFor } from "../../lib/create/finalReviewChipPresets";
import {
  inviteRuleCountsLabel,
  inviteRuleCountsSpoken,
} from "../../lib/create/ruleInviteCardMeta";

const origin = "https://communityrule.info";

const filledCards: CreateFlowState = {
  title: "Oak Park Commons",
  communityContext: "Neighbors who share tools.",
  selectedCoreValueIds: ["adaptability", "community-care", "solidarity"],
  coreValuesChipsSnapshot: [
    { id: "adaptability", label: "Adaptability", state: "selected" },
    { id: "community-care", label: "Community care", state: "selected" },
    { id: "solidarity", label: "Solidarity", state: "selected" },
  ],
  coreValueDetailsByChipId: {
    adaptability: { meaning: "We look after each other.", signals: "" },
    "community-care": { meaning: "We share the load.", signals: "" },
    solidarity: { meaning: "We show up.", signals: "" },
  },
  selectedCommunicationMethodIds: ["signal"],
  selectedMembershipMethodIds: ["open-admission"],
  selectedDecisionApproachIds: ["majority-rule"],
  selectedConflictManagementIds: ["conflict-ladder"],
  communicationMethodDetailsById: {
    signal: {
      corePrinciple: "We talk in the open.",
      logisticsAdmin: "Post in Signal.",
      codeOfConduct: "No pile-ons.",
    },
  },
  membershipMethodDetailsById: {
    "open-admission": {
      eligibility: "Anyone who shares the work.",
      joiningProcess: "Show up.",
      expectations: "Keep the keys.",
    },
  },
  decisionApproachDetailsById: {
    "majority-rule": {
      corePrinciple: "More than half carries it.",
      applicableScope: [],
      selectedApplicableScope: [],
      stepByStepInstructions: "Call the vote.",
      objectionsDeadlocks: "A tie waits a week.",
    },
  },
  conflictManagementDetailsById: {
    "conflict-ladder": {
      corePrinciple: "Start small.",
      applicableScope: [],
      selectedApplicableScope: [],
      processProtocol: "Talk, then mediate.",
      restorationFallbacks: "A panel if that fails.",
    },
  },
};

function publish(state: CreateFlowState) {
  const result = buildPublishPayload(state);
  if (result.ok === false) {
    throw new Error(result.error);
  }
  return result;
}

function markdownFor(state: CreateFlowState): string {
  const published = publish(state);
  return exportStoredRuleAsMarkdown(
    {
      id: "rule-1",
      title: published.title,
      summary: published.summary ?? null,
      document: published.document,
    },
    origin,
  );
}

describe("finished Rule from publish", () => {
  it("keeps every picked card on the finished Rule, RULE.md, and invite counts", () => {
    expect(isFinalReviewContinueBlocked(filledCards)).toBe(false);

    const published = publish(filledCards);
    const display = parsePublishedDocumentForCommunityRuleDisplay(
      published.document,
    );
    const byCategory = Object.fromEntries(
      display.map((section) => [
        section.categoryName,
        section.entries.map((entry) => entry.title),
      ]),
    );

    expect(byCategory.Values).toEqual([
      "Adaptability",
      "Community care",
      "Solidarity",
    ]);
    expect(byCategory.Communication).toEqual(["Signal"]);
    expect(byCategory.Membership).toEqual(["Open admission"]);
    expect(byCategory["Decision-making"]).toEqual(["Majority rule"]);
    expect(byCategory["Conflict management"]).toEqual(["Conflict ladder"]);

    const adaptability = display
      .find((section) => section.categoryName === "Values")
      ?.entries.find((entry) => entry.title === "Adaptability");
    expect(adaptability?.body).toBe("We look after each other.");
    expect(JSON.stringify(published.document)).not.toContain(
      "We change course when the situation changes",
    );

    const md = markdownFor(filledCards);
    expect(md).toContain("### Signal");
    expect(md).toContain("### Open admission");
    expect(md).toContain("### Majority rule");
    expect(md).toContain("### Conflict ladder");
    expect(md).toContain("### Adaptability");
    expect(md).not.toContain("We change course when the situation changes");

    expect(inviteRuleCountsLabel(published.document)).toBe(
      "3 VALUES AND 4 AGREEMENTS",
    );
    expect(inviteRuleCountsSpoken(published.document)).toBe(
      "three values and four agreements",
    );
  });

  it("prints values in the order of the values step, and keeps the stored order", () => {
    const ownId = "00000000-0000-4000-8000-000000000101";
    // The last value picked stands first in the draft.
    const picked = [
      { id: "solidarity", label: "Solidarity" },
      { id: ownId, label: "Tool care" },
      { id: "adaptability", label: "Adaptability" },
      { id: "community-care", label: "Community care" },
    ];
    const state: CreateFlowState = {
      ...filledCards,
      selectedCoreValueIds: picked.map(({ id }) => id),
      coreValuesChipsSnapshot: picked.map((value) => ({
        ...value,
        state: "selected",
      })),
    };
    const shown = ["Tool care", "Adaptability", "Community care", "Solidarity"];
    const titles = (document: unknown) =>
      parsePublishedDocumentForCommunityRuleDisplay(document)
        .find((section) => section.categoryName === "Values")
        ?.entries.map((entry) => entry.title);
    const { document } = publish(state);

    expect(titles(document)).toEqual(shown);
    expect(
      [...markdownFor(state).matchAll(/^### (.+)$/gm)]
        .map(([, title]) => title)
        .slice(0, 4),
    ).toEqual(shown);
    expect(
      (document.coreValues as Array<{ chipId: string }>).map(
        ({ chipId }) => chipId,
      ),
    ).toEqual(picked.map(({ id }) => id));
    // An older Rule names its values by number: 2 is Accountability.
    expect(
      titles({
        coreValues: [
          { chipId: "2", label: "Accountability", meaning: "", signals: "" },
          { chipId: ownId, label: "Tool care", meaning: "", signals: "" },
        ],
      }),
    ).toEqual(["Tool care", "Accountability"]);
  });

  it("prints a title-only custom card on the finished Rule and RULE.md", () => {
    const customId = "00000000-0000-4000-8000-000000000323";
    const state: CreateFlowState = {
      ...filledCards,
      selectedCommunicationMethodIds: [customId],
      customMethodCardMetaById: {
        [customId]: { label: "S13 comms card", supportText: "" },
      },
    };
    expect(isFinalReviewContinueBlocked(state)).toBe(true);

    const published = publish(state);
    const display = parsePublishedDocumentForCommunityRuleDisplay(
      published.document,
    );
    const communication = display.find(
      (section) => section.categoryName === "Communication",
    );
    expect(communication?.entries.map((entry) => entry.title)).toEqual([
      "S13 comms card",
    ]);

    const md = markdownFor(state);
    expect(md).toContain("### S13 comms card");
    expect(md).toContain("### Majority rule");
    expect(inviteRuleCountsLabel(published.document)).toBe(
      "3 VALUES AND 4 AGREEMENTS",
    );
  });

  describe("a library card with its own name or summary", () => {
    const librarySummary = methodSupportTextFor("communication", "signal");

    function reopen(state: CreateFlowState) {
      const published = publish(state);
      return createFlowStateFromPublishedRule({
        id: "rule-1",
        title: published.title,
        summary: published.summary ?? null,
        document: published.document,
      });
    }

    it("prints the new name alone and has it back when reopened", () => {
      const state: CreateFlowState = {
        ...filledCards,
        customMethodCardMetaById: {
          signal: { label: "Our phone tree", supportText: librarySummary },
        },
      };
      const md = markdownFor(state);
      expect(md).toContain("### Our phone tree");
      expect(md).not.toContain("### Signal");
      expect(librarySummary).not.toBe("");
      expect(md).not.toContain(librarySummary);
      expect(reopen(state).customMethodCardMetaById).toEqual({
        signal: { label: "Our phone tree", supportText: librarySummary },
      });
    });

    it("prints a changed summary and has it back when reopened", () => {
      const state: CreateFlowState = {
        ...filledCards,
        customMethodCardMetaById: {
          signal: { label: "Signal", supportText: "One group for each block." },
        },
      };
      const md = markdownFor(state);
      expect(md).toContain("### Signal");
      expect(md).toContain("One group for each block.");
      expect(reopen(state).customMethodCardMetaById).toEqual({
        signal: { label: "Signal", supportText: "One group for each block." },
      });
    });

    it("does not take old capitals in the name for a new name", () => {
      const published = publish(filledCards);
      const document = structuredClone(published.document) as {
        methodSelections: { membership: { label: string }[] };
      };
      document.methodSelections.membership[0].label = "Open Admission";
      expect(
        createFlowStateFromPublishedRule({
          id: "rule-1",
          title: published.title,
          summary: null,
          document,
        }).customMethodCardMetaById,
      ).toBeUndefined();
    });
  });
});
