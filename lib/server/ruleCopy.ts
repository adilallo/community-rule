import type { Prisma, PublishedRule } from "@prisma/client";
import { prisma } from "./db";
import { usableCopyLogo } from "./uploads/linkUploads";
import { holdUploads } from "./uploads/uploadsLock";

export type SavedRuleCopy = {
  rule: PublishedRule;
  document: Record<string, unknown>;
  /** The logo the copy got. Link it once nothing can undo the copy any more. */
  logoUrl: string | null;
  /** Spread into the answer, as Finish does. The copy is there all the same. */
  logoAnswer: { logoRemoved?: true };
};

/**
 * Saves a copy as a new Rule of `userId`, with the logo picked for it if that
 * can be used.
 *
 * @param logoUrl - From the request, so never saved unchecked
 * @param isInviteSession - Whoever opened an invitation did not log in and may use
 * only what this browser uploaded
 */
export async function saveRuleCopy({
  userId,
  isInviteSession = false,
  title,
  document,
  logoUrl,
}: {
  userId: string;
  isInviteSession?: boolean;
  title: string;
  document: Record<string, unknown>;
  logoUrl: string | undefined;
}): Promise<SavedRuleCopy> {
  return prisma.$transaction(async (tx) => {
    await holdUploads(tx);
    const usable = logoUrl
      ? await usableCopyLogo(tx, logoUrl, isInviteSession ? null : userId)
      : null;
    const withLogo = usable
      ? { ...document, communityAvatarUrl: usable }
      : document;
    const rule = await tx.publishedRule.create({
      data: {
        userId,
        title,
        summary: null,
        document: withLogo as Prisma.InputJsonValue,
        uneditedCopy: true,
      },
    });
    return {
      rule,
      document: withLogo,
      logoUrl: usable,
      logoAnswer: logoUrl && !usable ? { logoRemoved: true } : {},
    };
  });
}
