import type { CommunityRuleSection } from "../../app/components/type/CommunityRule/CommunityRule.types";
import { RULE_SECTION_CATEGORY } from "./ruleSectionCategory";

/** Staging still lists the September draft under this title. */
export const TEAM_RULE_DRAFT_TITLE = "The CommunityRule Project";

export const TEAM_RULE_TITLE = "CommunityRule Creative Team";

const TEAM_RULE_SUMMARY =
  "We build and maintain CommunityRule for the communities that use it. It is free for every community that wants to write down how it decides.";

/**
 * The parts are stored as finished text, never as card ids. A card id would
 * let the deck fill gaps with limits and votes the team never agreed to.
 */
export const TEAM_RULE_SECTIONS: CommunityRuleSection[] = [
  {
    categoryName: RULE_SECTION_CATEGORY.values,
    entries: [
      {
        title: "Craft",
        body: "We take care over every word, every screen and every line of code. When something looks off we go back and fix it.",
      },
      {
        title: "Forkability",
        body: "Anyone can copy our work and take it somewhere new. Our content is openly licensed and the code runs without our servers.",
      },
      {
        title: "Documentation",
        body: "We write down how we work so the next person can pick it up. A change is not done until its doc is done.",
      },
      {
        title: "Invention",
        body: "We make things we have not seen anywhere else. Any of us can build a rough version of an odd idea and show it before asking.",
      },
      {
        title: "Choice",
        body: "We only take on work we have said yes to. Any of us can hand work back without giving a reason. Tell the others where you left it.",
      },
    ],
  },
  {
    categoryName: RULE_SECTION_CATEGORY.communication,
    entries: [
      {
        title: "Linear",
        body: "Our open work lives in Linear. Each ticket says what needs doing and who is doing it.",
      },
      {
        title: "Matrix / Element",
        body: "Day-to-day work happens in a public Matrix room. Anything decided there goes into an issue the same day.",
      },
      {
        title: "How we run meetings",
        body: "We meet on one call a week with an agenda posted a day ahead. Notes go into our records within two days.",
      },
    ],
  },
  {
    categoryName: RULE_SECTION_CATEGORY.membership,
    entries: [
      {
        title: "Join by contributing",
        body: "Anyone whose work is merged is a contributor. A contributor joins the team when none of us objects.",
      },
      {
        title: "Who does what",
        body: "Dani Shipley decides on research, design, words and testing. Andy DiLallo decides on code and servers. Nathan Schneider decides on money and our work with the university lab.",
      },
    ],
  },
  {
    categoryName: RULE_SECTION_CATEGORY.decisionMaking,
    entries: [
      {
        title: "Lazy consensus",
        body: "This is how we make every big decision. A proposal goes to all three of us and passes after three working days if none of us objects. If one of us is away we wait up to ten. An objection stops it even if it comes late and we talk it through.",
      },
      {
        title: "Do-ocracy",
        body: "Whoever does the work decides how it gets done when a change is small and easy to undo. If one of us disagrees we talk on a call and then whoever has that job decides.",
      },
      {
        title: "Changing this Rule",
        body: "Anyone on the team or any contributor can propose a change in an issue. It passes after fourteen days if nobody on the team objects.",
      },
    ],
  },
  {
    categoryName: RULE_SECTION_CATEGORY.conflictManagement,
    entries: [
      {
        title: "Conflict ladder",
        body: "Talk to each other first. If that fails ask the third person on the team to sit in. If that does not settle it we agree on someone outside the team to help.",
      },
      {
        title: "Restorative practices",
        body: "Anyone who was harmed can tell whichever of us they trust. They never have to meet the person who harmed them. They say what would help put it right.",
      },
    ],
  },
];

export type AdoptedTeamRule = {
  title: string;
  summary: string;
  document: Record<string, unknown>;
};

/** The team's Rule, as stored and as Home shows it. */
export function buildAdoptedTeamRule(): AdoptedTeamRule {
  return {
    title: TEAM_RULE_TITLE,
    summary: TEAM_RULE_SUMMARY,
    document: {
      sections: structuredClone(TEAM_RULE_SECTIONS),
      omitSharedTerms: true,
    },
  };
}
