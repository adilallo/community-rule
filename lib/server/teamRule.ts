import type { CommunityRuleSection } from "../../app/components/type/CommunityRule/CommunityRule.types";
import { parsePublishedDocumentForCommunityRuleDisplay } from "../create/publishedDocumentToDisplaySections";
import { TEAM_RULE_TITLE } from "../create/teamRule";
import { LISTED_PUBLISHED_RULE_WHERE } from "../publishedRuleAccess";
import { prisma } from "./db";
import { isDatabaseConfigured } from "./env";

/**
 * The team's Rule as the database holds it, ready to show. `null` when it is
 * not listed or the database does not answer; Home then keeps its built-in copy.
 */
export async function loadStoredTeamRuleSections(): Promise<
  CommunityRuleSection[] | null
> {
  if (!isDatabaseConfigured()) return null;
  try {
    const row = await prisma.publishedRule.findFirst({
      // Anyone can publish a Rule with this title, and the seed can mark a
      // member's as `seeded`. Only the team's own is seeded and has no owner.
      where: {
        ...LISTED_PUBLISHED_RULE_WHERE,
        title: TEAM_RULE_TITLE,
        seeded: true,
        userId: null,
      },
      orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
      select: { document: true },
    });
    return row
      ? parsePublishedDocumentForCommunityRuleDisplay(row.document)
      : null;
  } catch {
    return null;
  }
}
