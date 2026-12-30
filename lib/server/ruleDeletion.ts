import { Prisma, type PrismaClient } from "@prisma/client";
import { startDeletedRuleCopies } from "./deletedRuleCopies";
import {
  deleteInvitesOfDeletedRule,
  rememberDeletedInvites,
} from "./deletedRuleInvites";
import { loadInvitedReaders, type InvitedReader } from "./invitedReaders";
import { makeRuleCopy, type RuleCopy } from "./ruleCopyPdf";
import { RULE_LOCK_TRANSACTION } from "./ruleLock";
import { makeRulePdfInOwnProcess } from "./rulePdfProcess";
import { deleteFreedFiles, letGoOfFiles } from "./uploads/deleteWithFiles";

const ATTEMPTS = 3;

/**
 * Stores the PDF, or that it is still to be made, and takes the Rule from its
 * owner. It stays readable for the people in `readers` until each has their
 * PDF. Call with the row locked.
 */
export async function markRuleDeleting(
  tx: Prisma.TransactionClient,
  copy: RuleCopy,
  readers: InvitedReader[],
): Promise<void> {
  const now = new Date();
  const { ruleId, updatedAt, title, filename, pdf } = copy;
  await tx.deletedRuleCopy.create({
    // Each mail that may be out moves the end to that of its link.
    data: { ruleId, title, filename, pdf, expiresAt: now },
    // Without this the database sends the whole PDF back.
    select: { ruleId: true },
  });
  await deleteInvitesOfDeletedRule(tx, {
    ruleId,
    id: { notIn: readers.map((reader) => reader.id) },
  });
  await tx.publishedRule.update({
    where: { id: ruleId },
    data: {
      deletingSince: now,
      userId: null,
      claimTokenHash: null,
      visibility: "private",
      shareSlug: null,
      exportTokenVersion: { increment: 1 },
      // The hourly job may have read this Rule already. Its follow-up would
      // bring the owner links to a Rule they deleted.
      followUpEmailSentAt: now,
      // The page of an invited person shows this as the last change.
      updatedAt,
    },
  });
}

/**
 * Runs a delete again when the Rule changed between its PDF and the lock, so
 * nobody is mailed an older version. `null` from `attempt` means that.
 */
async function untilUnchanged<T>(attempt: () => Promise<T | null>): Promise<T> {
  for (let count = 0; count < ATTEMPTS; count += 1) {
    const done = await attempt();
    if (done !== null) return done;
  }
  throw new Error("The Rule kept changing while it was being deleted");
}

type Outcome =
  | { state: "gone" }
  | { state: "deleted"; uploads: string[] }
  | { state: "waiting" };

/**
 * Deletes a finished Rule. People who were invited get their PDF first: the
 * Rule is gone for its owner at once, and gone for good when the last mail is
 * out. Throws with nothing changed when the PDF cannot be made.
 */
export async function deleteFinishedRule(
  db: PrismaClient,
  { ruleId, origin }: { ruleId: string; origin: string },
): Promise<{ invitedPeople: boolean }> {
  let invitedPeople = false;
  const outcome = await untilUnchanged<Outcome>(async () => {
    const found = await db.publishedRule.findUnique({
      where: { id: ruleId },
      select: {
        deletingSince: true,
        user: { select: { id: true, email: true } },
      },
    });
    if (!found) return { state: "gone" };
    const readers = found.deletingSince
      ? []
      : await loadInvitedReaders(db, [ruleId], found.user);
    invitedPeople ||= found.deletingSince !== null || readers.length > 0;
    const copy =
      readers.length > 0
        ? await makeRuleCopy(db, ruleId, origin, makeRulePdfInOwnProcess)
        : null;

    return db.$transaction(async (tx): Promise<Outcome | null> => {
      await tx.$queryRaw`SELECT "id" FROM "PublishedRule" WHERE "id" = ${ruleId} FOR UPDATE`;
      const rule = await tx.publishedRule.findUnique({
        where: { id: ruleId },
        select: {
          updatedAt: true,
          deletingSince: true,
          user: { select: { id: true, email: true } },
        },
      });
      if (!rule || rule.deletingSince) return { state: "gone" };
      const waiting = await loadInvitedReaders(tx, [ruleId], rule.user);
      if (waiting.length === 0) {
        const uploads = await letGoOfFiles(
          tx,
          Prisma.sql`"ruleId" = ${ruleId}`,
        );
        await rememberDeletedInvites(tx, { ruleId });
        await tx.publishedRule.delete({ where: { id: ruleId } });
        return { state: "deleted", uploads };
      }
      if (copy?.updatedAt.getTime() !== rule.updatedAt.getTime()) return null;
      await markRuleDeleting(tx, copy, waiting);
      return { state: "waiting" };
    }, RULE_LOCK_TRANSACTION);
  });

  if (outcome.state === "deleted") {
    await deleteFreedFiles(db, outcome.uploads);
  }
  if (outcome.state === "waiting") {
    invitedPeople = true;
    startDeletedRuleCopies(db, [ruleId], origin);
  }
  return { invitedPeople };
}
