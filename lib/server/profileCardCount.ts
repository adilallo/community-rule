import { prisma } from "./db";
import { getNavAuthAccountId, NAV_AUTH_LIMIT_MS } from "./navAuth";
import { invitedReaderWhere, ownedRuleWhere } from "./publishedRules";

async function countCards(): Promise<number | undefined> {
  const userId = await getNavAuthAccountId();
  if (!userId) return undefined;
  const [listed, owned, drafts] = await Promise.all([
    // One count for both lists: a Rule on both has one card.
    prisma.publishedRule.count({
      where: {
        OR: [
          ownedRuleWhere(userId),
          { stakeholders: { some: invitedReaderWhere(userId) } },
        ],
      },
    }),
    prisma.publishedRule.count({ where: ownedRuleWhere(userId) }),
    prisma.ruleDraft.count({ where: { userId } }),
  ]);
  // Above Rules the person only belongs to stands the No Rules card.
  const hasNoRulesCard = listed > 0 && owned + drafts === 0;
  return listed + drafts + (hasNoRulesCard ? 1 : 0);
}

/**
 * How many cards Profile is about to show, 0 for an account with none, so that
 * its gray shapes take the same room. `undefined` for nobody, and when the
 * answer fails or takes longer than the header may wait: the page goes out
 * without it.
 */
export async function getProfileCardCount(): Promise<number | undefined> {
  let limit: ReturnType<typeof setTimeout> | undefined;
  const tooLong = new Promise<undefined>((resolve) => {
    limit = setTimeout(() => resolve(undefined), NAV_AUTH_LIMIT_MS);
  });
  try {
    return await Promise.race([countCards(), tooLong]);
  } catch {
    return undefined;
  } finally {
    clearTimeout(limit);
  }
}
