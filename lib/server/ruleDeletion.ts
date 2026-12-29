import { Prisma, type PrismaClient } from "@prisma/client";
import {
  buildStoredRulePdfBytes,
  exportPdfFilename,
} from "../create/ruleExport";
import { startDeletedRuleCopies } from "./deletedRuleCopies";
import { loadInvitedReaders, type InvitedReader } from "./invitedReaders";
import { readPdfFont } from "./pdfFonts";
import { readPdfLogo } from "./pdfLogo";
import { RULE_LOCK_TRANSACTION } from "./ruleLock";
import { deleteFreedFiles, letGoOfFiles } from "./uploads/deleteWithFiles";

const ATTEMPTS = 3;

const RULE_TO_DELETE_SELECT = {
  id: true,
  title: true,
  summary: true,
  document: true,
  createdAt: true,
  updatedAt: true,
  agreementRecordedAt: true,
  agreementDate: true,
  agreementHow: true,
  agreementChanged: true,
} as const;

export type RuleCopy = {
  ruleId: string;
  /** The version in the PDF. */
  updatedAt: Date;
  title: string;
  filename: string;
  pdf: Uint8Array<ArrayBuffer>;
};

/** Reads the Rules and makes their PDFs. Throws when one cannot be made. */
export async function makeRuleCopies(
  db: Pick<Prisma.TransactionClient, "publishedRule">,
  ruleIds: string[],
  origin: string,
): Promise<Map<string, RuleCopy>> {
  const copies = new Map<string, RuleCopy>();
  if (ruleIds.length === 0) return copies;
  const rules = await db.publishedRule.findMany({
    where: { id: { in: ruleIds } },
    select: RULE_TO_DELETE_SELECT,
  });
  for (const rule of rules) {
    const { document } = rule;
    if (!document || typeof document !== "object" || Array.isArray(document)) {
      throw new Error("The Rule has no content to export");
    }
    const bytes = await buildStoredRulePdfBytes(
      {
        id: rule.id,
        title: rule.title,
        summary: rule.summary,
        document: document as Record<string, unknown>,
        finishedAt: rule.createdAt,
        agreementRecorded: rule.agreementRecordedAt != null,
        agreementDate: rule.agreementDate,
        agreementHow: rule.agreementHow,
        agreementChanged: rule.agreementChanged,
      },
      origin,
      readPdfFont,
      (url) => readPdfLogo(rule.id, url),
    );
    copies.set(rule.id, {
      ruleId: rule.id,
      updatedAt: rule.updatedAt,
      title: rule.title,
      filename: exportPdfFilename(rule.title),
      pdf: new Uint8Array(bytes),
    });
  }
  return copies;
}

/**
 * Stores the PDF and takes the Rule from its owner. It stays readable for the
 * people in `readers` until each has their PDF. Call with the row locked.
 */
export async function markRuleDeleting(
  tx: Prisma.TransactionClient,
  copy: RuleCopy,
  readers: InvitedReader[],
): Promise<void> {
  const now = new Date();
  const { ruleId, updatedAt, title, filename, pdf } = copy;
  await tx.deletedRuleCopy.create({
    data: { ruleId, title, filename, pdf, expiresAt: now },
  });
  await tx.ruleStakeholder.deleteMany({
    where: { ruleId, id: { notIn: readers.map((reader) => reader.id) } },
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
export async function untilUnchanged<T>(
  attempt: () => Promise<T | null>,
): Promise<T> {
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
    const copies = await makeRuleCopies(
      db,
      readers.length > 0 ? [ruleId] : [],
      origin,
    );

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
        await tx.publishedRule.delete({ where: { id: ruleId } });
        return { state: "deleted", uploads };
      }
      const copy = copies.get(ruleId);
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
