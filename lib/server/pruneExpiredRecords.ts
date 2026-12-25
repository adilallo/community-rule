import { WORKSHOP_INQUIRY_RETENTION_MS } from "../privacyRetention";
import { RULE_VISIBILITY } from "../ruleVisibility";
import { GUEST_RULE_CLAIM_MAX_AGE_MS } from "./guestRuleClaim";
import {
  uploadIdsStillNamed,
  type NamedUploadReader,
} from "./uploads/namedUploads";

const DAY_MS = 24 * 60 * 60 * 1000;
export const UNLINKED_UPLOAD_MAX_AGE_MS = DAY_MS;

export interface PruneStore extends Partial<NamedUploadReader> {
  session: {
    deleteMany: (args: {
      where: { expiresAt: { lt: Date }; userId?: string };
    }) => Promise<{ count: number }>;
  };
  magicLinkToken: {
    deleteMany: (args: {
      where: { expiresAt: { lt: Date } };
    }) => Promise<{ count: number }>;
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
  deletedRuleCopy?: {
    deleteMany: (_args: {
      where: { expiresAt: { lt: Date }; ruleId: { notIn: string[] } };
    }) => Promise<{ count: number }>;
  };
  upload?: {
    findMany: (args: {
      where: Record<string, unknown>;
      select: { id: true };
    }) => Promise<Array<{ id: string }>>;
    updateMany: (_args: {
      where: { id: { in: string[] } };
      data: { ruleId: null };
    }) => Promise<{ count: number }>;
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
      where: { id: { in: string[] }; userId: null; deletingSince: null };
    }) => Promise<{ count: number }>;
  };
}

export interface PruneExpiredResult {
  sessions: number;
  magicLinkTokens: number;
  emailChangeTokens: number;
  workshopInquiries: number;
  deletedRuleCopies: number;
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
 * carry), email-change tokens, old workshop inquiries, the PDFs of deleted
 * Rules after 30 days, unlinked uploads, and ownerless guest Rules whose claim
 * can no longer reach them.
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
  const deletedRuleCopies = await pruneDeletedRuleCopies(db, now);
  const unlinkedUploads = await pruneUnlinkedUploads(db, now, opts);
  const ownerlessRules = await pruneOwnerlessGuestRules(db, now, opts);

  return {
    sessions: sessions.count,
    magicLinkTokens: magicLinkTokens.count,
    emailChangeTokens: emailChangeTokens.count,
    workshopInquiries,
    deletedRuleCopies,
    unlinkedUploads,
    ownerlessRules,
  };
}

async function pruneDeletedRuleCopies(
  db: PruneStore,
  now: Date,
): Promise<number> {
  if (!db.deletedRuleCopy || !db.publishedRule) return 0;
  // Someone may still wait for the mail with this PDF, for example while mail
  // is down. Each mail that is taken moves `expiresAt` to the end of its link.
  const waiting = await db.publishedRule.findMany({
    where: { deletingSince: { not: null } },
    select: { id: true },
  });
  const deleted = await db.deletedRuleCopy.deleteMany({
    where: {
      expiresAt: { lt: now },
      ruleId: { notIn: waiting.map((row) => row.id) },
    },
  });
  return deleted.count;
}

async function stillNamed(
  db: PruneStore,
  ids: string[],
  exceptRuleIds?: string[],
): Promise<Set<string>> {
  if (!db.$queryRaw) return new Set();
  return uploadIdsStillNamed(db as NamedUploadReader, ids, exceptRuleIds);
}

async function pruneUnlinkedUploads(
  db: PruneStore,
  now: Date,
  opts: PruneExpiredOpts,
): Promise<number> {
  if (!db.upload) return 0;
  const cutoff = new Date(now.getTime() - UNLINKED_UPLOAD_MAX_AGE_MS);
  const rows = await db.upload.findMany({
    where: {
      ruleId: null,
      draftId: null,
      createdAt: { lt: cutoff },
    },
    select: { id: true },
  });
  const found = rows.map((row) => row.id);
  const named = await stillNamed(db, found);
  const ids = found.filter((id) => !named.has(id));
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
      deletingSince: null,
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
    const uploadIds = uploads.map((row) => row.id);
    const named = await stillNamed(db, uploadIds, ids);
    if (named.size > 0) {
      await db.upload.updateMany({
        where: { id: { in: [...named] } },
        data: { ruleId: null },
      });
    }
    const unused = uploadIds.filter((id) => !named.has(id));
    if (opts.deleteUploadFiles && unused.length > 0) {
      await opts.deleteUploadFiles(unused);
    }
  }
  const deleted = await db.publishedRule.deleteMany({
    // Claimed or deleted since the read above: not this job's any more.
    where: { id: { in: ids }, userId: null, deletingSince: null },
  });
  return deleted.count;
}
