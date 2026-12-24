import { describe, expect, it } from "vitest";
import { parsePublishedDocumentForCommunityRuleDisplay } from "../../lib/create/publishedDocumentToDisplaySections";
import { buildRuleExportDocument } from "../../lib/create/ruleExportModel";
import {
  TEAM_RULE_DRAFT_TITLE,
  TEAM_RULE_SECTIONS,
  TEAM_RULE_TITLE,
  buildAdoptedTeamRule,
} from "../../lib/create/teamRule";
import heroBanner from "../../messages/en/components/heroBanner.json";

/** The adopted wording, kept apart from the code so a changed word fails. */
const ADOPTED_PARTS = [
  [
    "Values",
    "Transparency",
    "Our decisions, money and meeting notes are open to anyone. We keep private only what would put a person at risk and security problems we have not fixed yet.",
  ],
  [
    "Values",
    "Forkability",
    "Anyone can copy our work and take it somewhere new. Our content is openly licensed and the code runs without our servers.",
  ],
  [
    "Values",
    "Documentation",
    "We write down how we work so the next person can pick it up. A change is not done until its doc is done.",
  ],
  [
    "Values",
    "Maintenance",
    "Keeping what we built working comes before building something new. Half of every release cycle goes to repair.",
  ],
  [
    "Values",
    "Voluntarism",
    "Everyone here chose to be here. Nobody is on call and stepping back needs no explanation.",
  ],
  [
    "Communication",
    "GitHub / GitLab",
    "Our code and our decisions live in issues on our own Gitea. A decision that is not in an issue did not happen.",
  ],
  [
    "Communication",
    "Matrix / Element",
    "Day-to-day work happens in a public Matrix room. Anything decided there goes into an issue the same day.",
  ],
  [
    "Communication",
    "Email distribution list",
    "An announce list tells the organizers who use CommunityRule about every change to the cards before it goes live.",
  ],
  [
    "Communication",
    "How we run meetings",
    "We meet on one call a week with an agenda posted a day ahead. Notes go into our records within two days.",
  ],
  [
    "Membership",
    "Join by contributing",
    "Anyone whose work is merged is a contributor. No application is needed.",
  ],
  [
    "Membership",
    "Companions",
    "Each newcomer is paired with a team member for their first term. The companion offers support and does not assess.",
  ],
  [
    "Decision-making",
    "Consensus decision-making",
    "The team makes final decisions by consensus. A proposal passes when every member agrees or stands aside.",
  ],
  [
    "Decision-making",
    "Lazy consensus",
    "A proposal posted as an issue passes after seventy-two hours with no objection. One reasoned objection sends it to the team.",
  ],
  [
    "Decision-making",
    "Do-ocracy",
    "Whoever does the work decides how it gets done when a change is small and easy to undo.",
  ],
  [
    "Decision-making",
    "Changing this Rule",
    "Anyone on the team or any contributor can propose a change in an issue. After fourteen days for comment the team decides by consensus.",
  ],
  [
    "Conflict management",
    "Conflict ladder",
    "Talk to each other first. If that fails each of you brings a friend and you try again.",
  ],
  [
    "Conflict management",
    "Hearing panel",
    "Three people hear serious cases. One is from the team, one is an organizer who uses CommunityRule and one has no tie to the university.",
  ],
  [
    "Conflict management",
    "Restorative practices",
    "Repair comes first. The person who was harmed decides whether a joint conversation happens.",
  ],
];

function displayedSections() {
  return parsePublishedDocumentForCommunityRuleDisplay(
    buildAdoptedTeamRule().document,
  );
}

function displayedParts(): string[][] {
  return displayedSections().flatMap((section) =>
    section.entries.map((entry) => [
      section.categoryName,
      entry.title,
      entry.body,
    ]),
  );
}

function chipTitles(categoryName: string): string[] {
  return displayedParts()
    .filter(([category]) => category === categoryName)
    .map(([, title]) => title);
}

describe("adopted team Rule", () => {
  it("uses the adopted title and Home hero summary", () => {
    const rule = buildAdoptedTeamRule();
    expect(rule.title).toBe(TEAM_RULE_TITLE);
    expect(rule.title).toBe(heroBanner.ruleCard.title);
    expect(rule.summary).toBe(heroBanner.ruleCard.description);
  });

  it("contains none of the old draft's title or summary", () => {
    const serialized = JSON.stringify(buildAdoptedTeamRule());
    expect(serialized).not.toContain(TEAM_RULE_DRAFT_TITLE);
    expect(serialized).not.toContain(
      "a free toolkit for writing down how communities make decisions",
    );
    expect(serialized).not.toContain("Skill-Based Contribution");
    expect(serialized).not.toContain("Conflict Resolution Council");
  });

  it("prints the adopted text under each part, word for word", () => {
    expect(displayedParts()).toEqual(ADOPTED_PARTS);
  });

  it("shows on Home exactly as a stored copy shows", () => {
    expect(displayedSections()).toEqual(TEAM_RULE_SECTIONS);
  });

  it("leaves no part without text, so a chip never opens empty", () => {
    const empty = displayedParts().filter(([, , body]) => body.trim() === "");
    expect(empty).toEqual([]);
  });

  it("prints no field labels and no Shared terms", () => {
    const sections = displayedSections();
    expect(sections.map((section) => section.categoryName)).toEqual([
      "Values",
      "Communication",
      "Membership",
      "Decision-making",
      "Conflict management",
    ]);
    const labeled = sections
      .flatMap((section) => section.entries)
      .filter((entry) => (entry.blocks ?? []).length > 0);
    expect(labeled).toEqual([]);
  });

  it("carries no card ids or vote share the deck text could come back through", () => {
    const { document } = buildAdoptedTeamRule();
    expect(Object.keys(document).sort()).toEqual([
      "omitSharedTerms",
      "sections",
    ]);
  });

  it("exports the same words, with no terms list", () => {
    const { title, summary, document } = buildAdoptedTeamRule();
    const exported = buildRuleExportDocument(
      { id: "team", title, summary, document },
      "https://example.org",
    );
    expect(exported.terms).toEqual([]);
    expect(
      exported.sections.flatMap((section) =>
        section.cards.map((card) => [
          section.title,
          card.title,
          card.lines.map((line) => line.body).join(" "),
        ]),
      ),
    ).toEqual(ADOPTED_PARTS);
  });

  it("displays the Home hero chip labels, using the deck name for Consensus", () => {
    const groups = heroBanner.ruleCard.categories;
    expect(chipTitles("Values")).toEqual(groups.values.chips);
    expect(chipTitles("Communication")).toEqual(groups.communication.chips);
    expect(chipTitles("Membership")).toEqual(groups.membership.chips);
    expect(chipTitles("Decision-making")).toEqual(
      groups.decisionMaking.chips.map((label) =>
        label === "Consensus" ? "Consensus decision-making" : label,
      ),
    );
    expect(chipTitles("Conflict management")).toEqual(
      groups.conflictManagement.chips,
    );
  });
});
