import { WORKSHOP_INQUIRY_RETENTION_MS } from "../privacyRetention";
import { RULE_VISIBILITY } from "../ruleVisibility";
import { GUEST_RULE_CLAIM_MAX_AGE_MS } from "./guestRuleClaim";
import { extractUploadIdsFromUnknown } from "./uploads/extractUploadIds";

const DAY_MS = 24 * 60 * 60 * 1000;
export const UNLINKED_UPLOAD_MAX_AGE_MS = DAY_MS;
/**
 * Counted from the draft's last save. Until then another tab, or the copy of
 * the draft in a browser, can still name the logo that was replaced.
 */
export const REPLACED_UPLOAD_MAX_AGE_MS = 30 * DAY_MS;

export interface PruneStore {
  session: {
    deleteMany: (args: {
      where: { expiresAt: { lt: Date }; userId?: string };
    }) => Promise<{ count: number }>;
  };
  magicLinkToken: {
    deleteMany: (args: {
      where: { expiresAt: { lt: Date } };
    }) => Promise<{ count: number }>;
    findMany?: (_args: {
      where: { draftUploadIds: { isEmpty: false } };
      select: { draftUploadIds: true };
    }) => Promise<Array<{ draftUploadIds: string[] }>>;
  };
  emailChangeToken: {
    deleteMany: (args: {
      where: { expiresAt: { lt: Date } };
    }) => Promise<{ count: number }>;
  };
  workshopInquiry: {
    deleteMany: (args: {
      where: { createdAt: { lt: Date } };
    }) => Promise<{ count: number }>;
  };
  upload?: {
    findMany: (args: {
      where: Record<string, unknown>;
      select: { id: true; draft?: { select: { payload: true } } };
    }) => Promise<
      Array<{ id: string; draft?: { payload: unknown } | null }>
    >;
    deleteMany: (args: {
      where: Record<string, unknown>;
    }) => Promise<{ count: number }>;
  };
  publishedRule?: {
    findMany: (args: {
      where: Record<string, unknown>;
      select: { id: true };
    }) => Promise<Array<{ id: string }>>;
    deleteMany: (args: {
      where: { id: { in: string[] } };
    }) => Promise<{ count: number }>;
  };
}

export interface PruneExpiredResult {
  sessions: number;
  magicLinkTokens: number;
  emailChangeTokens: number;
  workshopInquiries: number;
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
  deleteUploadFiles?: (ids: string[]) => Promise<void>;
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
 */
export async function pruneExpiredRecords(
  db: PruneStore,
  now = new Date(),
  opts: PruneExpiredOpts = {},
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
  const unlinkedUploads = await pruneUnlinkedUploads(db, now, opts);
  const ownerlessRules = await pruneOwnerlessGuestRules(db, now, opts);

  return {
    sessions: sessions.count,
    magicLinkTokens: magicLinkTokens.count,
    emailChangeTokens: emailChangeTokens.count,
    workshopInquiries,
    unlinkedUploads,
    ownerlessRules,
  };
}

async function pruneUnlinkedUploads(
  db: PruneStore,
  now: Date,
  opts: PruneExpiredOpts,
): Promise<number> {
  if (!db.upload) return 0;
  const cutoff = new Date(now.getTime() - UNLINKED_UPLOAD_MAX_AGE_MS);
  const replacedCutoff = new Date(now.getTime() - REPLACED_UPLOAD_MAX_AGE_MS);
  // Expired links are gone by now, so every link found here still works.
  const links =
    (await db.magicLinkToken.findMany?.({
      where: { draftUploadIds: { isEmpty: false } },
      select: { draftUploadIds: true },
    })) ?? [];
  const waiting = new Set(links.flatMap((link) => link.draftUploadIds));
  const rows = await db.upload.findMany({
    where: {
      ruleId: null,
      OR: [
        { draftId: null, createdAt: { lt: cutoff } },
        { draft: { updatedAt: { lt: replacedCutoff } } },
      ],
    },
    select: { id: true, draft: { select: { payload: true } } },
  });
  // A draft keeps its id from save to save, so a file stays linked to it after
  // the person picks another one.
  const ids = rows
    .filter(
      (row) =>
        !waiting.has(row.id) &&
        !extractUploadIdsFromUnknown(row.draft?.payload).includes(row.id),
    )
    .map((row) => row.id);
  if (ids.length === 0) return 0;
  if (opts.deleteUploadFiles) {
    await opts.deleteUploadFiles(ids);
  }
  const deleted = await db.upload.deleteMany({
    where: { id: { in: ids } },
  });
  return deleted.count;
}

async function pruneOwnerlessGuestRules(
  db: PruneStore,
  now: Date,
  opts: PruneExpiredOpts,
): Promise<number> {
  if (!db.publishedRule) return 0;
  const claimCutoff = new Date(now.getTime() - GUEST_RULE_CLAIM_MAX_AGE_MS);
  const rows = await db.publishedRule.findMany({
    where: {
      userId: null,
      createdAt: { lt: claimCutoff },
      seeded: false,
      visibility: { not: RULE_VISIBILITY.public_and_featured },
    },
    select: { id: true },
  });
  const ids = rows.map((row) => row.id);
  if (ids.length === 0) return 0;
  if (db.upload) {
    const uploads = await db.upload.findMany({
      where: { ruleId: { in: ids } },
      select: { id: true },
    });
    if (opts.deleteUploadFiles && uploads.length > 0) {
      await opts.deleteUploadFiles(uploads.map((row) => row.id));
    }
  }
  const deleted = await db.publishedRule.deleteMany({
    where: { id: { in: ids } },
  });
  return deleted.count;
}
