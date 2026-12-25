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
import communication from "../../messages/en/create/customRule/communication.json";
import conflictManagement from "../../messages/en/create/customRule/conflictManagement.json";
import coreValues from "../../messages/en/create/customRule/coreValues.json";
import decisionApproaches from "../../messages/en/create/customRule/decisionApproaches.json";
import membership from "../../messages/en/create/customRule/membership.json";

/** The adopted wording, kept apart from the code so a changed word fails. */
const ADOPTED_PARTS = [
  [
    "Values",
    "Craft",
    "We take care over every word, every screen and every line of code. When something looks off we go back and fix it.",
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
    "Invention",
    "We make things we have not seen anywhere else. Any of us can build a rough version of an odd idea and show it before asking.",
  ],
  [
    "Values",
    "Choice",
    "We only take on work we have said yes to. Any of us can hand work back without giving a reason. Tell the others where you left it.",
  ],
  [
    "Communication",
    "Linear",
    "Our open work lives in Linear. Each ticket says what needs doing and who is doing it.",
  ],
  [
    "Communication",
    "Matrix / Element",
    "Day-to-day work happens in a public Matrix room. Anything decided there goes into an issue the same day.",
  ],
  [
    "Communication",
    "How we run meetings",
    "We meet on one call a week with an agenda posted a day ahead. Notes go into our records within two days.",
  ],
  [
    "Membership",
    "Join by contributing",
    "Anyone whose work is merged is a contributor. A contributor joins the team when none of us objects.",
  ],
  [
    "Membership",
    "Who does what",
    "Dani Shipley decides on research, design, words and testing. Andy DiLallo decides on code and servers. Nathan Schneider decides on money and our work with the university lab.",
  ],
  [
    "Decision-making",
    "Lazy consensus",
    "This is how we make every big decision. A proposal goes to all three of us and passes after three working days if none of us objects. If one of us is away we wait up to ten. An objection stops it even if it comes late and we talk it through.",
  ],
  [
    "Decision-making",
    "Do-ocracy",
    "Whoever does the work decides how it gets done when a change is small and easy to undo. If one of us disagrees we talk on a call and then whoever has that job decides.",
  ],
  [
    "Decision-making",
    "Changing this Rule",
    "Anyone on the team or any contributor can propose a change in an issue. It passes after fourteen days if nobody on the team objects.",
  ],
  [
    "Conflict management",
    "Conflict ladder",
    "Talk to each other first. If that fails ask the third person on the team to sit in. If that does not settle it we agree on someone outside the team to help.",
  ],
  [
    "Conflict management",
    "Restorative practices",
    "Anyone who was harmed can tell whichever of us they trust. They never have to meet the person who harmed them. They say what would help put it right.",
  ],
];

/** No longer in the team's Rule. The library still offers them to everyone. */
const DROPPED_PARTS = [
  "Email distribution list",
  "Consensus decision-making",
  "Hearing panel",
  "GitHub / GitLab",
  "Transparency",
  "Maintenance",
  "Voluntarism",
  "Companions",
  "Consent",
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

  it("names its parts exactly as the Home card's chips do", () => {
    const chips = Object.values(heroBanner.ruleCard.categories).map(
      ({ name, chips: labels }) => ({ name, labels }),
    );
    const parts = displayedSections().map(({ categoryName, entries }) => ({
      name: categoryName,
      labels: entries.map(({ title }) => title),
    }));
    expect(chips).toEqual(parts);
  });
});

describe("the team's Rule and the library", () => {
  const library = new Map(
    [
      ...coreValues.values.map(({ label, meaning }) => ({
        label,
        text: meaning,
      })),
      ...[communication, membership, decisionApproaches, conflictManagement]
        .flatMap(
          ({ methods }): { label: string; supportText: string }[] => methods,
        )
        .map(({ label, supportText }) => ({ label, text: supportText })),
    ].map(({ label, text }) => [label, text]),
  );

  it("keeps the parts the team made for itself out of the library", () => {
    const ownParts = ADOPTED_PARTS.map(([, title]) => title).filter(
      (title) => !library.has(title),
    );
    expect(ownParts).toEqual([
      "Craft",
      "Invention",
      "Choice",
      "Linear",
      "Who does what",
    ]);
  });

  it("leaves the parts the team dropped in the library", () => {
    const titles = ADOPTED_PARTS.map(([, title]) => title);
    for (const dropped of DROPPED_PARTS) {
      expect(titles).not.toContain(dropped);
      expect(library.has(dropped)).toBe(true);
    }
  });

  it("shows the team's words where the library has a part of the same name", () => {
    const shared = displayedParts().filter(([, title]) => library.has(title));
    expect(shared).toHaveLength(10);
    for (const [, title, body] of shared) {
      expect(body).not.toBe(library.get(title));
    }
  });
});
