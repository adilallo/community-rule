import { Prisma, type PrismaClient } from "@prisma/client";
import { WORKSHOP_INQUIRY_RETENTION_MS } from "../privacyRetention";
import { RULE_VISIBILITY } from "../ruleVisibility";
import { GUEST_RULE_CLAIM_MAX_AGE_MS } from "./guestRuleClaim";
import { getUploadRootFromEnv } from "./uploads/uploadRoot";
import { lockUploads } from "./uploads/uploadsLock";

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
  extends Pick<PrismaClient, "$queryRaw" | "$transaction"> {
  session: ExpiredRows<{ expiresAt: { lt: Date } }>;
  magicLinkToken: ExpiredRows<{ expiresAt: { lt: Date } }>;
  emailChangeToken: ExpiredRows<{ expiresAt: { lt: Date } }>;
  workshopInquiry: ExpiredRows<{ createdAt: { lt: Date } }>;
}

export interface PruneExpiredResult {
  sessions: number;
  magicLinkTokens: number;
  emailChangeTokens: number;
  workshopInquiries: number;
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
  /** Gets only files whose row is gone for good. */
  deleteUploadFiles: (ids: string[]) => Promise<void>;
}

/**
 * Delete expired sessions, login/save-progress tokens (and the draft they
 * carry), email-change tokens, old workshop inquiries, uploads that no Rule,
 * draft or working login link uses, and ownerless guest Rules whose claim can
 * no longer reach them.
 *
 * Does not delete stakeholder rows, accounts, or invitation token hashes.
 * Verify already rejects an invite once `inviteExpiresAt` has passed. The
 * hash is how `/invite/expired` finds that row to send a new link, including
 * after the original link was used. Resend clears `acceptedAt` so the new
 * token is unused.
 *
 * Throws before the first delete when UPLOAD_ROOT is not set: once a row is
 * gone, nothing leads to its file any more.
 */
export async function pruneExpiredRecords(
  db: PruneStore,
  now = new Date(),
  opts: PruneExpiredOpts,
): Promise<PruneExpiredResult> {
  if (!getUploadRootFromEnv()) {
    throw new Error("UPLOAD_ROOT is not set, so nothing was deleted");
  }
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
  const unreachable = await deleteUnreachable(db, now);
  await opts.deleteUploadFiles(unreachable.uploads);

  return {
    sessions: sessions.count,
    magicLinkTokens: magicLinkTokens.count,
    emailChangeTokens: emailChangeTokens.count,
    workshopInquiries,
    unlinkedUploads: unreachable.uploads.length,
    ownerlessRules: unreachable.rules,
  };
}

type FoundRow = { id: string };

/** `ms` before `now`, as Postgres keeps times: in UTC and without a zone. */
function before(now: Date, ms: number): Prisma.Sql {
  const at = new Date(now.getTime() - ms).toISOString();
  return Prisma.sql`(${at}::timestamptz AT TIME ZONE 'UTC')`;
}

function isOldGuestRule(now: Date): Prisma.Sql {
  return Prisma.sql`
    "userId" IS NULL
    AND "createdAt" < ${before(now, GUEST_RULE_CLAIM_MAX_AGE_MS)}
    AND NOT "seeded"
    AND "visibility" <> ${RULE_VISIBILITY.public_and_featured}::"RuleVisibility"`;
}

/**
 * `freed` are the files of guest Rules deleted just before. A draft keeps its
 * id from save to save, so a file stays linked to it after the person picks
 * another one. And a file has one link, but a copy of a Rule can show it too:
 * only the saved text says who still needs it.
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
    AND "id" NOT IN (
      SELECT lower(named[1])
      FROM (
        SELECT "document"::text AS body FROM "PublishedRule"
        UNION ALL SELECT "payload"::text FROM "RuleDraft"
        UNION ALL SELECT "draftPayload"::text FROM "MagicLinkToken"
      ) AS saved,
      LATERAL regexp_matches(saved.body, '/api/uploads/([0-9a-f-]{36})', 'gi') AS named
    )`;
}

/** Guest Rules nobody can claim any more, and files nothing names. */
async function deleteUnreachable(
  db: PruneStore,
  now: Date,
): Promise<{ rules: number; uploads: string[] }> {
  // Saves wait while the lock is held, so take it only when there is work.
  const found = await db.$queryRaw<FoundRow[]>`
    (SELECT "id" FROM "PublishedRule" WHERE ${isOldGuestRule(now)} LIMIT 1)
    UNION ALL
    (SELECT "id" FROM "Upload" WHERE ${isUnusedUpload(now)} LIMIT 1)`;
  if (found.length === 0) return { rules: 0, uploads: [] };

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
      const uploads = await tx.$queryRaw<FoundRow[]>`
        DELETE FROM "Upload" WHERE ${isUnusedUpload(now, freedIds)} RETURNING "id"`;
      return {
        rules: deleted.count,
        uploads: uploads.map((upload) => upload.id),
      };
    },
    { timeout: 30_000 },
  );
}
