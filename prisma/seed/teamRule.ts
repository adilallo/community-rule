import { isDeepStrictEqual } from "node:util";
import type { Prisma, PrismaClient } from "@prisma/client";
import { publishedRuleAnalyticsFromDocument } from "../../lib/create/publishedRuleAnalytics";
import {
  TEAM_RULE_DRAFT_TITLE,
  TEAM_RULE_TITLE,
  buildAdoptedTeamRule,
} from "../../lib/create/teamRule";
import { RULE_VISIBILITY } from "../../lib/ruleVisibility";

/**
 * Rows the seed may write. Someone can claim or delete a Rule between the
 * seed's read and its write, so every write repeats this as well as the read.
 * A Rule being deleted has no owner and no claim, so without `deletingSince`
 * the seed would make it public again.
 */
const SEED_MAY_WRITE = {
  userId: null,
  deletingSince: null,
  OR: [{ seeded: true }, { claimTokenHash: null }],
} satisfies Prisma.PublishedRuleWhereInput;

const MAX_WRITE_TRIES = 3;

export type SeedTeamRuleResult = {
  action: "created" | "updated" | "unchanged";
  id: string;
  title: string;
};

/** Null when the chosen row stopped being the seed's to write. */
async function trySeedTeamRule(
  prisma: PrismaClient,
): Promise<SeedTeamRuleResult | null> {
  const adopted = buildAdoptedTeamRule();
  const document = adopted.document as Prisma.InputJsonValue;
  const analytics = publishedRuleAnalyticsFromDocument(adopted.document);
  const data = {
    title: adopted.title,
    summary: adopted.summary,
    document,
    visibility: RULE_VISIBILITY.public_and_featured,
    communityLocation: analytics.communityLocation,
    orgType: analytics.orgType,
    seeded: true,
    claimTokenHash: null,
  };

  const rows = await prisma.publishedRule.findMany({
    where: {
      title: { in: [TEAM_RULE_DRAFT_TITLE, TEAM_RULE_TITLE] },
      ...SEED_MAY_WRITE,
    },
    orderBy: [{ seeded: "desc" }, { createdAt: "asc" }],
    select: {
      id: true,
      title: true,
      summary: true,
      document: true,
      visibility: true,
      communityLocation: true,
      orgType: true,
      seeded: true,
      claimTokenHash: true,
    },
  });

  const canonical =
    rows.find((row) => row.seeded) ??
    rows.find((row) => row.title === TEAM_RULE_DRAFT_TITLE) ??
    rows[0];

  if (!canonical) {
    const row = await prisma.publishedRule.create({
      data: {
        userId: null,
        ...data,
      },
      select: { id: true, title: true },
    });
    return { action: "created", id: row.id, title: row.title };
  }

  const matches =
    canonical.title === data.title &&
    canonical.summary === data.summary &&
    canonical.visibility === data.visibility &&
    canonical.communityLocation === data.communityLocation &&
    canonical.orgType === data.orgType &&
    canonical.seeded === true &&
    canonical.claimTokenHash === null &&
    isDeepStrictEqual(canonical.document, data.document);

  let action: SeedTeamRuleResult["action"] = "unchanged";
  if (!matches) {
    const { count } = await prisma.publishedRule.updateMany({
      where: { id: canonical.id, ...SEED_MAY_WRITE },
      data,
    });
    if (count === 0) return null;
    action = "updated";
  }

  const extraIds = rows
    .filter(
      (row) =>
        row.id !== canonical.id &&
        row.visibility === RULE_VISIBILITY.public_and_featured,
    )
    .map((row) => row.id);
  if (extraIds.length > 0) {
    const { count } = await prisma.publishedRule.updateMany({
      where: { id: { in: extraIds }, ...SEED_MAY_WRITE },
      data: { visibility: RULE_VISIBILITY.private },
    });
    if (count > 0) action = "updated";
  }

  return { action, id: canonical.id, title: data.title };
}

/**
 * Replaces the old "The CommunityRule Project" draft with the adopted Rule,
 * or inserts it when the environment has neither row.
 * Every container start runs this, so only catalog rows (userId null) are
 * matched: a member's Rule with either title is never overwritten or hidden, nor
 * is one a guest's browser can still claim. A claim left on the seeded row is
 * cleared, or the browser that made it could edit, delete or keep the team's Rule.
 * Any other featured catalog row with either title is taken out of the catalog
 * so a second copy cannot stay public with a stale document.
 */
export async function seedTeamRule(
  prisma: PrismaClient,
): Promise<SeedTeamRuleResult> {
  for (let attempt = 0; attempt < MAX_WRITE_TRIES; attempt += 1) {
    const result = await trySeedTeamRule(prisma);
    if (result) return result;
  }
  throw new Error(
    `The team Rule was not written: its row changed hands ${MAX_WRITE_TRIES} times while the seed ran. Run the seed again.`,
  );
}
