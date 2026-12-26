import type { Prisma, RuleDraft } from "@prisma/client";
import { createFlowStateHasAnswers } from "../create/finishedAnswers";
import { logger } from "../logger";
import { prisma } from "./db";
import { getSessionPepper, isDatabaseConfigured } from "./env";
import { hashSessionToken } from "./hash";
import {
  replacesAnotherDraft,
  storedAnswers,
  withoutAddress,
} from "./ruleDrafts";

/**
 * What a login link's draft does to the account's: takes its place, leaves it
 * alone, or needs the person to say which of the two is deleted.
 */
export type LinkDraftOutcome = "save" | "keep" | "ask";

export function linkDraftOutcome(
  linkPayload: Prisma.JsonValue,
  account: RuleDraft | null,
): LinkDraftOutcome {
  if (!account) return "save";
  const fromLink = withoutAddress(storedAnswers({ payload: linkPayload }));
  if (!createFlowStateHasAnswers(fromLink)) return "keep";
  return replacesAnotherDraft(fromLink, account) ? "ask" : "save";
}

/**
 * For the page a login link opens. Only reads, so a mail scanner or a reload
 * neither spends the link nor touches a draft.
 *
 * @returns the save of the account's draft that this link would replace, or
 * null when there is nothing to ask.
 */
export async function draftQuestionForLoginLink(
  token: string,
): Promise<string | null> {
  if (!isDatabaseConfigured()) return null;
  try {
    const link = await prisma.magicLinkToken.findUnique({
      where: { tokenHash: hashSessionToken(token, getSessionPepper()) },
    });
    if (!link || link.draftPayload == null || link.expiresAt < new Date()) {
      return null;
    }
    const user = await prisma.user.findUnique({
      where: { email: link.email },
      select: { draft: true },
    });
    const account = user?.draft ?? null;
    return account && linkDraftOutcome(link.draftPayload, account) === "ask"
      ? account.updatedAt.toISOString()
      : null;
  } catch (err) {
    // Continue still works: opening the link asks again before it replaces.
    logger.error("login link: could not read the account's draft", err);
    return null;
  }
}
