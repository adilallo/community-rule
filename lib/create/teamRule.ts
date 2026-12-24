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
        title: "Transparency",
        body: "Our decisions, money and meeting notes are open to anyone. We keep private only what would put a person at risk and security problems we have not fixed yet.",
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
        title: "Maintenance",
        body: "Keeping what we built working comes before building something new. Half of every release cycle goes to repair.",
      },
      {
        title: "Voluntarism",
        body: "Everyone here chose to be here. Nobody is on call and stepping back needs no explanation.",
      },
    ],
  },
  {
    categoryName: RULE_SECTION_CATEGORY.communication,
    entries: [
      {
        title: "GitHub / GitLab",
        body: "Our code and our decisions live in issues on our own Gitea. A decision that is not in an issue did not happen.",
      },
      {
        title: "Matrix / Element",
        body: "Day-to-day work happens in a public Matrix room. Anything decided there goes into an issue the same day.",
      },
      {
        title: "Email distribution list",
        body: "An announce list tells the organizers who use CommunityRule about every change to the cards before it goes live.",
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
        body: "Anyone whose work is merged is a contributor. No application is needed.",
      },
      {
        title: "Companions",
        body: "Each newcomer is paired with a team member for their first term. The companion offers support and does not assess.",
      },
    ],
  },
  {
    categoryName: RULE_SECTION_CATEGORY.decisionMaking,
    entries: [
      {
        title: "Consensus decision-making",
        body: "The team makes final decisions by consensus. A proposal passes when every member agrees or stands aside.",
      },
      {
        title: "Lazy consensus",
        body: "A proposal posted as an issue passes after seventy-two hours with no objection. One reasoned objection sends it to the team.",
      },
      {
        title: "Do-ocracy",
        body: "Whoever does the work decides how it gets done when a change is small and easy to undo.",
      },
      {
        title: "Changing this Rule",
        body: "Anyone on the team or any contributor can propose a change in an issue. After fourteen days for comment the team decides by consensus.",
      },
    ],
  },
  {
    categoryName: RULE_SECTION_CATEGORY.conflictManagement,
    entries: [
      {
        title: "Conflict ladder",
        body: "Talk to each other first. If that fails each of you brings a friend and you try again.",
      },
      {
        title: "Hearing panel",
        body: "Three people hear serious cases. One is from the team, one is an organizer who uses CommunityRule and one has no tie to the university.",
      },
      {
        title: "Restorative practices",
        body: "Repair comes first. The person who was harmed decides whether a joint conversation happens.",
      },
    ],
  },
];

export type AdoptedTeamRule = {
  title: string;
  summary: string;
  document: Record<string, unknown>;
};

/** The Rule the team adopted on 30 Oct, as stored and as Home shows it. */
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
