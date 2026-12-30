import { Prisma, type PrismaClient } from "@prisma/client";
import {
  DELETED_RULE_INVITE_RETENTION_MS,
  WORKSHOP_INQUIRY_RETENTION_MS,
} from "../privacyRetention";
import { RULE_VISIBILITY } from "../ruleVisibility";
import { GUEST_RULE_CLAIM_MAX_AGE_MS } from "./guestRuleClaim";
import { isNamedNowhere } from "./uploads/namedNowhere";
import { uploadRootProblem } from "./uploads/uploadRoot";
import { lockUploads } from "./uploads/uploadsLock";
import { utcTime } from "./utcTime";

const DAY_MS = 24 * 60 * 60 * 1000;
const UNLINKED_UPLOAD_MAX_AGE_MS = DAY_MS;
/**
 * Counted from the draft's last save. Until then another tab, or the copy of
 * the draft in a browser, can still name the logo that was replaced.
 */
const REPLACED_UPLOAD_MAX_AGE_MS = 30 * DAY_MS;

type ExpiredRows<Where> = {
  deleteMany: (args: { where: Where }) => Promise<{ count: number }>;
};

export interface PruneStore
  extends Pick<PrismaClient, "$executeRaw" | "$queryRaw" | "$transaction"> {
  session: ExpiredRows<{ expiresAt: { lt: Date } }>;
  magicLinkToken: ExpiredRows<{ expiresAt: { lt: Date } }>;
  emailChangeToken: ExpiredRows<{ expiresAt: { lt: Date } }>;
  workshopInquiry: ExpiredRows<{ createdAt: { lt: Date } }>;
  deletedRuleInvite: ExpiredRows<{ deletedAt: { lt: Date } }>;
}

export interface PruneExpiredResult {
  sessions: number;
  magicLinkTokens: number;
  emailChangeTokens: number;
  workshopInquiries: number;
  deletedRuleCopies: number;
  deletedRuleInvites: number;
  /** With the files of the guest Rules deleted in the same run. */
  unlinkedUploads: number;
  ownerlessRules: number;
}

export async function deleteExpiredWorkshopInquiries(
  db: Pick<PruneStore, "workshopInquiry">,
  now = new Date(),
): Promise<number> {
  const cutoff = new Date(now.getTime() - WORKSHOP_INQUIRY_RETENTION_MS);
  const result = await db.workshopInquiry.deleteMany({
    where: { createdAt: { lt: cutoff } },
  });
  return result.count;
}

export interface PruneExpiredOpts {
  /** Returns the ids whose file is gone. The other rows stay for the next run. */
  deleteUploadFiles: (ids: string[]) => Promise<string[]>;
}

/**
 * Delete expired sessions, login/save-progress tokens (and the draft they
 * carry), email-change tokens, old workshop inquiries, the PDFs of deleted
 * Rules and the link codes of their invitations, uploads that no Rule, draft or
 * working login link uses, and ownerless guest Rules whose claim can no longer
 * reach them.
 *
 * Does not delete stakeholder rows, accounts, or invitation token hashes.
 * Verify already rejects an invite once `inviteExpiresAt` has passed. The
 * hash is how `/invite/expired` finds that row to send a new link, including
 * after the original link was used. Resend clears `acceptedAt` so the new
 * token is unused.
 *
 * Throws without a working UPLOAD_ROOT, after everything that has no file: a
 * wrong setting must not keep people's data longer than promised. Rules and
 * uploads stay, because once a row is gone, nothing leads to its file any more.
 */
export async function pruneExpiredRecords(
  db: PruneStore,
  now = new Date(),
  opts: PruneExpiredOpts,
): Promise<PruneExpiredResult> {
  const sessions = await db.session.deleteMany({
    where: { expiresAt: { lt: now } },
  });
  const magicLinkTokens = await db.magicLinkToken.deleteMany({
    where: { expiresAt: { lt: now } },
  });
  const emailChangeTokens = await db.emailChangeToken.deleteMany({
    where: { expiresAt: { lt: now } },
  });
  const workshopInquiries = await deleteExpiredWorkshopInquiries(db, now);
  const deletedRuleCopies = await deleteOldRuleCopies(db, now);
  const deletedRuleInvites = await db.deletedRuleInvite.deleteMany({
    where: {
      deletedAt: {
        lt: new Date(now.getTime() - DELETED_RULE_INVITE_RETENTION_MS),
      },
    },
  });

  const problem = await uploadRootProblem();
  if (problem) {
    throw new Error(`${problem}, so guest Rules and uploads were kept`);
  }
  const unreachable = await deleteUnreachable(db, now, opts);

  return {
    sessions: sessions.count,
    magicLinkTokens: magicLinkTokens.count,
    emailChangeTokens: emailChangeTokens.count,
    workshopInquiries,
    deletedRuleCopies,
    deletedRuleInvites: deletedRuleInvites.count,
    unlinkedUploads: unreachable.uploads,
    ownerlessRules: unreachable.rules,
  };
}

/**
 * Not while someone still waits for the mail with this PDF, for example while
 * mail is down. Each mail that is taken moves `expiresAt` to the end of its
 * link.
 */
function deleteOldRuleCopies(db: PruneStore, now: Date): Promise<number> {
  return db.$executeRaw`
    DELETE FROM "DeletedRuleCopy" AS copy
    WHERE copy."expiresAt" < ${before(now, 0)} AND NOT EXISTS (
      SELECT 1 FROM "PublishedRule" AS rule
      WHERE rule."id" = copy."ruleId" AND rule."deletingSince" IS NOT NULL
    )`;
}

type FoundRow = { id: string };

/** `ms` before `now`. */
function before(now: Date, ms: number): Prisma.Sql {
  return utcTime(new Date(now.getTime() - ms));
}

function isOldGuestRule(now: Date): Prisma.Sql {
  return Prisma.sql`
    "userId" IS NULL
    AND "deletingSince" IS NULL
    AND "createdAt" < ${before(now, GUEST_RULE_CLAIM_MAX_AGE_MS)}
    AND NOT "seeded"
    AND "visibility" <> ${RULE_VISIBILITY.public_and_featured}::"RuleVisibility"`;
}

/**
 * `freed` are the files of guest Rules deleted just before. A draft keeps its
 * id from save to save, so a file stays linked to it after the person picks
 * another one.
 */
function isUnusedUpload(now: Date, freed: string[] = []): Prisma.Sql {
  return Prisma.sql`
    "ruleId" IS NULL
    AND (
      "id" = ANY(${freed})
      OR ("draftId" IS NULL
        AND "createdAt" < ${before(now, UNLINKED_UPLOAD_MAX_AGE_MS)})
      OR "draftId" IN (SELECT "id" FROM "RuleDraft"
        WHERE "updatedAt" < ${before(now, REPLACED_UPLOAD_MAX_AGE_MS)})
    )
    AND ${isNamedNowhere}`;
}

/** Guest Rules nobody can claim any more, and files nothing names. */
async function deleteUnreachable(
  db: PruneStore,
  now: Date,
  { deleteUploadFiles }: PruneExpiredOpts,
): Promise<{ rules: number; uploads: number }> {
  // Saves wait while the lock is held, so take it only when there is work.
  const found = await db.$queryRaw<FoundRow[]>`
    (SELECT "id" FROM "PublishedRule" WHERE ${isOldGuestRule(now)} LIMIT 1)
    UNION ALL
    (SELECT "id" FROM "Upload" WHERE ${isUnusedUpload(now)} LIMIT 1)`;
  if (found.length === 0) return { rules: 0, uploads: 0 };

  return db.$transaction(
    async (tx) => {
      await lockUploads(tx);
      // A claim does not hold the uploads lock, so its row is locked here.
      const rules = await tx.$queryRaw<FoundRow[]>`
        SELECT "id" FROM "PublishedRule" WHERE ${isOldGuestRule(now)} FOR UPDATE`;
      const ruleIds = rules.map((rule) => rule.id);
      // Deleting the Rule would take its files' rows along, also of a file
      // that another Rule shows.
      const freed = await tx.$queryRaw<FoundRow[]>`
        UPDATE "Upload" SET "ruleId" = NULL
        WHERE "ruleId" = ANY(${ruleIds}) RETURNING "id"`;
      const deleted = await tx.publishedRule.deleteMany({
        where: { id: { in: ruleIds } },
      });
      const freedIds = freed.map((upload) => upload.id);
      const unused = await tx.$queryRaw<FoundRow[]>`
        SELECT "id" FROM "Upload" WHERE ${isUnusedUpload(now, freedIds)}`;
      // Last, and with the lock still held: no save can name a file that is
      // going, and if the commit fails, the next run finds its row again.
      const gone = await deleteUploadFiles(unused.map((upload) => upload.id));
      const uploads = await tx.upload.deleteMany({
        where: { id: { in: gone } },
      });
      return { rules: deleted.count, uploads: uploads.count };
    },
    { timeout: 30_000 },
  );
}
