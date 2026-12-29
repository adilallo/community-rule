import type { Prisma, RuleDraft } from "@prisma/client";
import type { CreateFlowState } from "../../app/(app)/create/types";
import { buildPublishPayload } from "../create/buildPublishPayload";
import { wouldEmptyCreateFlowDraft } from "../create/draftHydrationUtils";
import {
  answersVersion,
  createFlowStateHasAnswers,
  withoutAddress,
} from "../create/finishedAnswers";
import { migrateLegacyCreateFlowState } from "../create/migrateLegacyCreateFlowState";
import { prisma } from "./db";
import { savedRuleWithContent } from "./savedRules";
import { deleteDiskFilesForUploadIds } from "./uploads/deleteUploadedFiles";
import { extractUploadIdsFromUnknown } from "./uploads/extractUploadIds";
import { isNamedNowhere } from "./uploads/namedNowhere";
import { holdUploads, lockUploads } from "./uploads/uploadsLock";
import { withoutMissingLogo } from "./uploads/withoutMissingLogo";
import { publishRuleBodySchema } from "./validation/createFlowSchemas";

/**
 * One version of an account's draft. The draft keeps its id from save to save,
 * so only the time of the save or the answers tell two versions apart.
 */
export type DraftVersion = { revision?: Date; answers?: string };

/** A save can wait behind a cleanup, and a cleanup behind a save. */
export const DRAFT_TRANSACTION_TIMEOUT_MS = 15_000;

/** Everything that decides about a draft holds these two locks. */
export async function lockedDraft(
  tx: Prisma.TransactionClient,
  userId: string,
): Promise<RuleDraft | null> {
  await holdUploads(tx);
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${userId}, 1))`;
  return tx.ruleDraft.findUnique({ where: { userId } });
}

/** The answers in a saved draft, or in the draft a login link carries. */
export function storedAnswers(
  draft: { payload: Prisma.JsonValue } | null,
): CreateFlowState | null {
  const payload = draft?.payload;
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return null;
  }
  return migrateLegacyCreateFlowState(payload as Record<string, unknown>);
}

function isVersion(draft: RuleDraft, version: DraftVersion): boolean {
  if (version.revision?.getTime() === draft.updatedAt.getTime()) return true;
  const stored = storedAnswers(draft);
  return (
    stored !== null &&
    version.answers !== undefined &&
    answersVersion(stored) === version.answers
  );
}

/**
 * True when saving `incoming` would delete answers it was not made from: the
 * account's draft is another save than the one `incoming` started as, and says
 * something else.
 */
export function replacesAnotherDraft(
  incoming: CreateFlowState,
  account: RuleDraft | null,
): boolean {
  if (!account) return false;
  const saved = withoutAddress(storedAnswers(account));
  return (
    createFlowStateHasAnswers(saved) &&
    incoming.serverDraftRevision !== account.updatedAt.toISOString() &&
    answersVersion(withoutAddress(incoming)) !== answersVersion(saved)
  );
}

/**
 * Removes the row and lets go of its files, which would otherwise be deleted
 * along with it. Returns their ids for `deleteUnusedFiles`.
 */
async function removeDraft(
  tx: Prisma.TransactionClient,
  draft: RuleDraft,
): Promise<string[]> {
  const files = await tx.upload.findMany({
    where: { draftId: draft.id },
    select: { id: true },
  });
  if (files.length > 0) {
    await tx.upload.updateMany({
      where: { draftId: draft.id },
      data: { draftId: null },
    });
  }
  await tx.ruleDraft.delete({ where: { id: draft.id } });
  return files.map((file) => file.id);
}

/**
 * Runs after the draft is gone for certain. A save that was waiting for the
 * lock goes first, so its files are looked up here and not before.
 */
async function deleteUnusedFiles(
  ids: string[],
  published: unknown,
): Promise<void> {
  const used = new Set(extractUploadIdsFromUnknown(published));
  const candidates = ids.filter((id) => !used.has(id.toLowerCase()));
  if (candidates.length === 0) return;
  await prisma.$transaction(
    async (tx) => {
      await lockUploads(tx);
      const unused = await tx.$queryRaw<{ id: string }[]>`
        SELECT "id" FROM "Upload"
        WHERE "id" = ANY(${candidates}) AND "draftId" IS NULL AND "ruleId" IS NULL
          AND ${isNamedNowhere}`;
      // A row left here goes with the daily cleanup.
      const gone = await deleteDiskFilesForUploadIds(
        unused.map((row) => row.id),
      );
      await tx.upload.deleteMany({ where: { id: { in: gone } } });
    },
    { timeout: DRAFT_TRANSACTION_TIMEOUT_MS },
  );
}

/**
 * Remove the account's in-progress draft and the files only it uses. With
 * `only`, a draft that is neither that save nor those answers stays.
 */
export async function deleteRuleDraftForUser(
  userId: string,
  only?: DraftVersion,
  published?: unknown,
): Promise<void> {
  const files = await prisma.$transaction(
    async (tx) => {
      const draft = await lockedDraft(tx, userId);
      if (!draft || (only && !isVersion(draft, only))) return [];
      return removeDraft(tx, draft);
    },
    { timeout: DRAFT_TRANSACTION_TIMEOUT_MS },
  );
  await deleteUnusedFiles(files, published);
}

/** True when Finish already made a Rule of exactly these answers. */
async function isAlreadyFinished(
  tx: Prisma.TransactionClient,
  userId: string,
  payload: CreateFlowState,
  answers: string,
): Promise<boolean> {
  if (payload.editingPublishedRuleId || payload.lastFinish !== answers) {
    return false;
  }
  const built = buildPublishPayload(payload);
  if (built.ok === false) return false;
  const { title, summary, document } = built;
  const rule = publishRuleBodySchema.safeParse(
    JSON.parse(JSON.stringify({ title, summary, document })),
  );
  if (!rule.success) return false;
  const { document: savedAs } = await withoutMissingLogo(
    tx,
    rule.data.document,
  );
  const saved = await savedRuleWithContent(tx, userId, {
    title: rule.data.title,
    summary: rule.data.summary,
    document: savedAs,
  });
  return saved !== undefined;
}

export type SaveRuleDraftResult =
  | { status: "saved"; draft: RuleDraft }
  | { status: "alreadyFinished" }
  | { status: "wouldEmpty" }
  | { status: "anotherDraft"; revision: string };

/**
 * Save the account's draft. Answers that Finish already saved as a Rule are
 * not put back, or Profile would show that Rule as in progress. The look at
 * the other draft and the write share one lock, so no save can slip in between.
 */
export async function saveRuleDraftForUser(
  userId: string,
  payload: CreateFlowState,
): Promise<SaveRuleDraftResult> {
  const answers = answersVersion(payload);
  const { result, files } = await prisma.$transaction(
    async (tx): Promise<{ result: SaveRuleDraftResult; files: string[] }> => {
      const existing = await lockedDraft(tx, userId);
      const stored = storedAnswers(existing);
      if (stored && wouldEmptyCreateFlowDraft(payload, stored)) {
        return { result: { status: "wouldEmpty" }, files: [] };
      }
      if (await isAlreadyFinished(tx, userId, payload, answers)) {
        const revision = new Date(payload.serverDraftRevision ?? NaN);
        const isSource = existing && isVersion(existing, { revision, answers });
        return {
          result: { status: "alreadyFinished" },
          files: isSource ? await removeDraft(tx, existing) : [],
        };
      }
      if (existing && replacesAnotherDraft(payload, existing)) {
        const revision = existing.updatedAt.toISOString();
        return { result: { status: "anotherDraft", revision }, files: [] };
      }
      const json = payload as Prisma.InputJsonValue;
      const draft = await tx.ruleDraft.upsert({
        where: { userId },
        create: { userId, payload: json },
        update: { payload: json },
      });
      return { result: { status: "saved", draft }, files: [] };
    },
    { timeout: DRAFT_TRANSACTION_TIMEOUT_MS },
  );
  await deleteUnusedFiles(files, payload);
  return result;
}
