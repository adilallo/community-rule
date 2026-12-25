import type { Prisma, RuleDraft } from "@prisma/client";
import type { CreateFlowState } from "../../app/(app)/create/types";
import {
  answersVersion,
  createFlowStateHasAnswers,
} from "../create/finishedAnswers";
import { logger } from "../logger";
import { prisma } from "./db";
import { getSessionPepper, isDatabaseConfigured } from "./env";
import { hashSessionToken } from "./hash";
import { storedAnswers } from "./ruleDrafts";

/**
 * What a login link's draft does to the account's: takes its place, leaves it
 * alone, or needs the person to say which of the two is deleted.
 */
export type LinkDraftOutcome = "save" | "keep" | "ask";

/** Without the address: the account the link opens already has it. */
function answersIn(draft: { payload: Prisma.JsonValue }): CreateFlowState {
  return { ...storedAnswers(draft), communitySaveEmail: undefined };
}

export function linkDraftOutcome(
  linkPayload: Prisma.JsonValue,
  account: RuleDraft | null,
): LinkDraftOutcome {
  if (!account) return "save";
  const fromLink = answersIn({ payload: linkPayload });
  if (!createFlowStateHasAnswers(fromLink)) return "keep";
  const saved = answersIn(account);
  if (!createFlowStateHasAnswers(saved)) return "save";
  const isNewerCopy =
    fromLink.serverDraftRevision === account.updatedAt.toISOString();
  return isNewerCopy || answersVersion(fromLink) === answersVersion(saved)
    ? "save"
    : "ask";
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
