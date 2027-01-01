import { prisma } from "./db";
import { getNavAuthAccountId, NAV_AUTH_LIMIT_MS } from "./navAuth";
import { invitedReaderWhere, ownedRuleWhere } from "./publishedRules";

export type ProfileCardCount = {
  /** The account's own Rules and its draft. */
  own: number;
  /** Whether the first of them is the draft, which has fewer links. */
  hasDraft: boolean;
  /** Rules the person was invited to, which have a section of their own. */
  belongTo: number;
};

async function countCards(): Promise<ProfileCardCount | undefined> {
  const userId = await getNavAuthAccountId();
  if (!userId) return undefined;
  const [listed, owned, drafts] = await Promise.all([
    // One count for both lists: a Rule on both is an own one.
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
  return {
    own: owned + drafts,
    hasDraft: drafts > 0,
    belongTo: listed - owned,
  };
}

/**
 * Which cards Profile is about to show in each of its two lists, so that its
 * gray shapes take the same room. `undefined` for nobody, and when the
 * answer fails or takes longer than the header may wait: the page goes out
 * without it.
 */
export async function getProfileCardCount(): Promise<
  ProfileCardCount | undefined
> {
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
