import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { buildPublishPayload } from "../../lib/create/buildPublishPayload";
import {
  communicationPresetFor,
  conflictManagementPresetFor,
  decisionApproachPresetFor,
  membershipPresetFor,
} from "../../lib/create/finalReviewChipPresets";
import { parsePublishedDocumentForCommunityRuleDisplay } from "../../lib/create/publishedDocumentToDisplaySections";
import {
  buildPrintableRuleHtmlDocument,
  exportStoredRuleAsMarkdown,
} from "../../lib/create/ruleExport";
import { buildRuleExportDocument } from "../../lib/create/ruleExportModel";
import communication from "../../messages/en/create/customRule/communication.json";
import conflictManagement from "../../messages/en/create/customRule/conflictManagement.json";
import coreValues from "../../messages/en/create/customRule/coreValues.json";
import decisionApproaches from "../../messages/en/create/customRule/decisionApproaches.json";
import membership from "../../messages/en/create/customRule/membership.json";

const REPO_ROOT = path.resolve(__dirname, "..", "..");

const cardTextFiles = [
  "messages/en/create/customRule",
  "data/create/customRule",
  "data/templates",
].flatMap((folder) =>
  readdirSync(path.join(REPO_ROOT, folder), { recursive: true })
    .map(String)
    .filter((file) => file.endsWith(".json"))
    .map((file) => path.join(folder, file)),
);

const cards = [conflictManagement, decisionApproaches, membership].flatMap(
  (deck) =>
    (deck.methods as { id: string; sections: object }[]).map((card) => ({
      id: card.id,
      text: JSON.stringify(card.sections),
    })),
);

const TURNOUTS: Record<string, number> = {
  // Also says how many must take part in the token vote itself.
  "token-votes-for-big-decisions": 2,
  // A quarter, or a tenth in a group of more than a hundred.
  "emergency-decisions": 2,
  // One for the delegates' own vote, one for the group's vote on a recall.
  "consensus-seeking-with-delegates": 2,
  // Those who vote here are not members, so there is no count to take a share of.
  "a-voice-for-people-without-a-vote": 0,
};

const OLD_TERMS = /supermajority share|our quorum/i;

describe("shares and turnout in card text", () => {
  it.each(cardTextFiles)("are spelled out in %s", (file) => {
    expect(readFileSync(path.join(REPO_ROOT, file), "utf8")).not.toMatch(
      OLD_TERMS,
    );
  });

  it("are spelled out in a finished Rule with the whole library, and in its downloads", () => {
    const ids = (deck: { methods: { id: string }[] }) =>
      deck.methods.map(({ id }) => id);
    function filled<T>(
      deck: { methods: { id: string }[] },
      presetFor: (_id: string) => T,
    ) {
      return Object.fromEntries(ids(deck).map((id) => [id, presetFor(id)]));
    }
    const made = buildPublishPayload({
      title: "Tern Street Tool Library",
      selectedCoreValueIds: coreValues.values.map(({ id }) => id),
      coreValuesChipsSnapshot: coreValues.values.map(({ id, label }) => ({
        id,
        label,
        state: "selected",
      })),
      coreValueDetailsByChipId: Object.fromEntries(
        coreValues.values.map(({ id, meaning, signals }) => [
          id,
          { meaning, signals },
        ]),
      ),
      selectedCommunicationMethodIds: ids(communication),
      communicationMethodDetailsById: filled(
        communication,
        communicationPresetFor,
      ),
      selectedMembershipMethodIds: ids(membership),
      membershipMethodDetailsById: filled(membership, membershipPresetFor),
      selectedDecisionApproachIds: ids(decisionApproaches),
      decisionApproachDetailsById: filled(
        decisionApproaches,
        decisionApproachPresetFor,
      ),
      selectedConflictManagementIds: ids(conflictManagement),
      conflictManagementDetailsById: filled(
        conflictManagement,
        conflictManagementPresetFor,
      ),
    });
    if (!made.ok) throw new Error("not a finished draft");
    const rule = {
      id: "rule-1",
      title: made.title,
      summary: null,
      document: made.document,
    };
    const origin = "https://communityrule.info";
    const prints = {
      page: JSON.stringify(
        parsePublishedDocumentForCommunityRuleDisplay(made.document),
      ),
      // The PDF draws from this, and splits its lines.
      pdf: JSON.stringify(buildRuleExportDocument(rule, origin)),
      markdown: exportStoredRuleAsMarkdown(rule, origin),
      print: buildPrintableRuleHtmlDocument(rule, origin),
    };
    for (const [name, text] of Object.entries(prints)) {
      expect(text, name).toContain("three quarters of the active members");
      expect(text, name).toContain(
        decisionApproaches.consensusLevelDisplay.supermajorityShare,
      );
      expect(text, name).not.toMatch(OLD_TERMS);
    }
  });

  it("come with one turnout on every card that asks for three quarters", () => {
    const asking = cards.filter(({ text }) => text.includes("three quarters"));
    expect(asking.map(({ id }) => id)).toContain("changing-this-rule");
    for (const { id, text } of asking) {
      const turnouts =
        text.match(
          /a tenth (is enough|in a group|in a network|of it)|a quarter of active members must vote/g,
        ) ?? [];
      expect(turnouts, id).toHaveLength(TURNOUTS[id] ?? 1);
    }
  });
});
