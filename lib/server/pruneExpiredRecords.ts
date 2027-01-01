import { Prisma, type PrismaClient } from "@prisma/client";
import { WORKSHOP_INQUIRY_RETENTION_MS } from "../privacyRetention";
import { RULE_VISIBILITY } from "../ruleVisibility";
import {
  countOldInviteCodes,
  forgetOldInviteCodes,
} from "./deletedRuleInvites";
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
  extends Pick<
    PrismaClient,
    | "$executeRaw"
    | "$queryRaw"
    | "$transaction"
    | "deletedRuleInvite"
    | "publishedRule"
  > {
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
  deletedRuleCopies: number;
  /** Also those of people who still wait for their PDF. */
  deletedRuleInviteCodes: number;
  /** With the files of the guest Rules deleted in the same run. */
  unlinkedUploads: number;
  ownerlessRules: number;
}

const isExpired = (now: Date) => ({ expiresAt: { lt: now } });

const isOldInquiry = (now: Date) => ({
  createdAt: { lt: new Date(now.getTime() - WORKSHOP_INQUIRY_RETENTION_MS) },
});

export async function deleteExpiredWorkshopInquiries(
  db: Pick<PruneStore, "workshopInquiry">,
  now = new Date(),
): Promise<number> {
  const result = await db.workshopInquiry.deleteMany({
    where: isOldInquiry(now),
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
 * Does not delete stakeholder rows or accounts. Invitation token hashes stay
 * too, until the Rule has been deleted for 30 days. Verify already rejects an
 * invite once `inviteExpiresAt` has passed. The hash is how `/invite/expired`
 * finds that row to send a new link, including after the original link was used.
 * Resend clears `acceptedAt` so the new token is unused.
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
    where: isExpired(now),
  });
  const magicLinkTokens = await db.magicLinkToken.deleteMany({
    where: isExpired(now),
  });
  const emailChangeTokens = await db.emailChangeToken.deleteMany({
    where: isExpired(now),
  });
  const workshopInquiries = await deleteExpiredWorkshopInquiries(db, now);
  const deletedRuleCopies = await deleteOldRuleCopies(db, now);
  const deletedRuleInviteCodes = await forgetOldInviteCodes(db, now);

  const problem = await uploadRootProblem();
  if (problem) throw new Error(keptWithout(problem));
  const unreachable = await deleteUnreachable(db, now, opts);

  return {
    sessions: sessions.count,
    magicLinkTokens: magicLinkTokens.count,
    emailChangeTokens: emailChangeTokens.count,
    workshopInquiries,
    deletedRuleCopies,
    deletedRuleInviteCodes,
    unlinkedUploads: unreachable.uploads,
    ownerlessRules: unreachable.rules,
  };
}

interface ListedRow {
  id: string;
  createdAt: Date;
}

interface ExpiredRecordsList {
  /** What {@link pruneExpiredRecords} would return for the same `now`. */
  counts: PruneExpiredResult;
  rules: ListedRow[];
  uploads: ListedRow[];
  /** Seeded or featured Rules. The cleanup never deletes one, however old. */
  keptRules: number;
  /** Why a run would stop before guest Rules and uploads, or null. */
  problem: string | null;
}

/**
 * What {@link pruneExpiredRecords} would delete now. Only reads, and holds up no
 * save. A file that cannot be deleted from the disk is listed all the same.
 */
export async function listExpiredRecords(
  db: PrismaClient,
  now = new Date(),
): Promise<ExpiredRecordsList> {
  const rootProblem = await uploadRootProblem();
  return db.$transaction(
    async (tx) => {
      await tx.$executeRaw`SET TRANSACTION READ ONLY`;
      const { rules, uploads } = rootProblem
        ? { rules: [], uploads: [] }
        : await findUnreachable(tx, now);
      const [copies] = await tx.$queryRaw<{ count: number }[]>`
        SELECT count(*)::int AS "count" FROM "DeletedRuleCopy" AS copy
        WHERE ${isOldRuleCopy(now)}`;
      const [kept] = await tx.$queryRaw<{ count: number }[]>`
        SELECT count(*)::int AS "count" FROM "PublishedRule"
        WHERE "deletingSince" IS NULL AND ${isSeededOrFeatured}`;
      return {
        counts: {
          sessions: await tx.session.count({ where: isExpired(now) }),
          magicLinkTokens: await tx.magicLinkToken.count({
            where: isExpired(now),
          }),
          emailChangeTokens: await tx.emailChangeToken.count({
            where: isExpired(now),
          }),
          workshopInquiries: await tx.workshopInquiry.count({
            where: isOldInquiry(now),
          }),
          deletedRuleCopies: copies.count,
          deletedRuleInviteCodes: await countOldInviteCodes(tx, now),
          unlinkedUploads: uploads.length,
          ownerlessRules: rules.length,
        },
        rules,
        uploads,
        keptRules: kept.count,
        problem: rootProblem && keptWithout(rootProblem),
      };
    },
    { isolationLevel: "RepeatableRead", timeout: 30_000 },
  );
}

const keptWithout = (problem: string) =>
  `${problem}, so guest Rules and uploads were kept`;

/**
 * Not while someone still waits for the mail with this PDF, for example while
 * mail is down. Each mail that is taken moves `expiresAt` to the end of its
 * link.
 */
function isOldRuleCopy(now: Date): Prisma.Sql {
  return Prisma.sql`
    copy."expiresAt" < ${before(now, 0)} AND NOT EXISTS (
      SELECT 1 FROM "PublishedRule" AS rule
      WHERE rule."id" = copy."ruleId" AND rule."deletingSince" IS NOT NULL
    )`;
}

function deleteOldRuleCopies(db: PruneStore, now: Date): Promise<number> {
  return db.$executeRaw`
    DELETE FROM "DeletedRuleCopy" AS copy WHERE ${isOldRuleCopy(now)}`;
}

type FoundRow = { id: string };

/** `ms` before `now`. */
function before(now: Date, ms: number): Prisma.Sql {
  return utcTime(new Date(now.getTime() - ms));
}

const isSeededOrFeatured = Prisma.sql`
  ("seeded" OR "visibility" = ${RULE_VISIBILITY.public_and_featured}::"RuleVisibility")`;

function isOldGuestRule(now: Date): Prisma.Sql {
  return Prisma.sql`
    "userId" IS NULL
    AND "deletingSince" IS NULL
    AND "createdAt" < ${before(now, GUEST_RULE_CLAIM_MAX_AGE_MS)}
    AND NOT ${isSeededOrFeatured}`;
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

/**
 * What {@link deleteUnreachable} would delete. It runs after the expired login
 * links and the guest Rules are gone, and both can name a file. So its condition
 * is read here from the same tables without those rows.
 */
async function findUnreachable(
  tx: Prisma.TransactionClient,
  now: Date,
): Promise<{ rules: ListedRow[]; uploads: ListedRow[] }> {
  const rules = await tx.$queryRaw<ListedRow[]>`
    SELECT "id", "createdAt" FROM "PublishedRule" WHERE ${isOldGuestRule(now)}
    ORDER BY "createdAt", "id"`;
  const ruleIds = rules.map((rule) => rule.id);
  const freed = await tx.upload.findMany({
    where: { ruleId: { in: ruleIds } },
    select: { id: true },
  });
  const freedIds = freed.map((upload) => upload.id);
  const links = await tx.magicLinkToken.findMany({
    where: isExpired(now),
    select: { id: true },
  });
  const linkIds = links.map((link) => link.id);
  const uploads = await tx.$queryRaw<ListedRow[]>`
    WITH "PublishedRule" AS (
      SELECT * FROM "PublishedRule" WHERE "id" <> ALL(${ruleIds})
    ), "MagicLinkToken" AS (
      SELECT * FROM "MagicLinkToken" WHERE "id" <> ALL(${linkIds})
    ), "Upload" AS (
      SELECT "id", "draftId", "createdAt",
        CASE WHEN "id" = ANY(${freedIds}) THEN NULL ELSE "ruleId" END AS "ruleId"
      FROM "Upload"
    )
    SELECT "id", "createdAt" FROM "Upload" WHERE ${isUnusedUpload(now, freedIds)}
    ORDER BY "createdAt", "id"`;
  return { rules, uploads };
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
