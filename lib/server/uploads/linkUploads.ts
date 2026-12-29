import type { Prisma } from "@prisma/client";
import { logger } from "../../logger";
import { prisma } from "../db";
import { extractUploadIdsFromUnknown } from "./extractUploadIds";
import { browserHoldsUploadGrant } from "./uploadGrantCookie";

type UploadClaimRow = {
  id: string;
  userId: string | null;
  ruleId: string | null;
  draftId: string | null;
};

async function loadUploadRows(
  ids: string[],
  db: Prisma.TransactionClient = prisma,
): Promise<UploadClaimRow[]> {
  if (ids.length === 0) return [];
  return db.upload.findMany({
    where: { id: { in: ids } },
    select: { id: true, userId: true, ruleId: true, draftId: true },
  });
}

/**
 * A save may take a file only when it is unlinked (or already on this Rule)
 * and was made by this account or browser.
 */
async function idsClaimableForRule(
  rows: UploadClaimRow[],
  opts: { ruleId: string; userId: string | null },
): Promise<string[]> {
  const out: string[] = [];
  for (const row of rows) {
    if (row.ruleId != null && row.ruleId !== opts.ruleId) continue;
    if (row.ruleId === opts.ruleId) {
      out.push(row.id);
      continue;
    }
    if (opts.userId != null && row.userId === opts.userId) {
      out.push(row.id);
      continue;
    }
    if (row.userId == null && (await browserHoldsUploadGrant(row.id))) {
      out.push(row.id);
    }
  }
  return out;
}

async function idsClaimableForDraft(
  rows: UploadClaimRow[],
  opts: DraftUploads,
): Promise<string[]> {
  const out: string[] = [];
  for (const row of rows) {
    if (row.ruleId != null) continue;
    if (row.draftId != null && row.draftId !== opts.draftId) continue;
    if (row.userId === opts.userId) {
      out.push(row.id);
      continue;
    }
    if (
      row.userId == null &&
      (opts.linkUploadIds?.includes(row.id) ||
        (await browserHoldsUploadGrant(row.id)))
    ) {
      out.push(row.id);
    }
  }
  return out;
}

/**
 * The files a login link may hand to the account that opens it. The link can
 * be opened in a browser that uploaded nothing, so this has to be settled in
 * the one that asks: a draft can name anyone's file.
 */
export async function uploadIdsForLoginLink(
  payload: unknown,
): Promise<string[]> {
  const out: string[] = [];
  for (const row of await loadUploadRows(
    extractUploadIdsFromUnknown(payload),
  )) {
    const isUnclaimed =
      row.userId == null && row.draftId == null && row.ruleId == null;
    if (isUnclaimed && (await browserHoldsUploadGrant(row.id))) {
      out.push(row.id);
    }
  }
  return out;
}

/**
 * The address of a logo picked for a copy, or `null` when it cannot be used. The
 * reason stays out of the answer on purpose.
 *
 * @param userId - `null` when nobody is logged in: then only this browser counts
 */
export async function usableCopyLogo(
  db: Prisma.TransactionClient,
  logoUrl: string,
  userId: string | null,
): Promise<string | null> {
  const [row] = await loadUploadRows(extractUploadIdsFromUnknown(logoUrl), db);
  if (!row || row.draftId != null || row.ruleId != null) return null;
  const isTheirs =
    row.userId == null
      ? await browserHoldsUploadGrant(row.id)
      : row.userId === userId;
  return isTheirs ? `/api/uploads/${row.id}` : null;
}

export async function linkUploadsToRule(opts: {
  ruleId: string;
  document: unknown;
  userId: string | null;
}): Promise<void> {
  const ids = extractUploadIdsFromUnknown(opts.document);
  if (ids.length === 0) return;
  try {
    const rows = await loadUploadRows(ids);
    const claimable = await idsClaimableForRule(rows, opts);
    if (claimable.length === 0) return;
    await prisma.upload.updateMany({
      where: {
        id: { in: claimable },
        AND: [
          { OR: [{ ruleId: null }, { ruleId: opts.ruleId }] },
          opts.userId
            ? { OR: [{ userId: opts.userId }, { userId: null }] }
            : { userId: null },
        ],
      },
      data: {
        ruleId: opts.ruleId,
        draftId: null,
        ...(opts.userId ? { userId: opts.userId } : {}),
      },
    });
  } catch (err) {
    logger.warn("[uploads] failed to link uploads to rule", opts.ruleId, err);
  }
}

type DraftUploads = {
  draftId: string;
  payload: unknown;
  userId: string;
  /** From the login link that carried this draft. */
  linkUploadIds?: string[];
};

/**
 * Throws, unlike `linkUploadsToDraft`: a login link is spent in the same
 * transaction, and no later save in a browser that uploaded nothing could
 * claim the file.
 */
export async function claimUploadsForDraft(
  db: Prisma.TransactionClient,
  opts: DraftUploads,
): Promise<void> {
  const rows = await loadUploadRows(
    extractUploadIdsFromUnknown(opts.payload),
    db,
  );
  const claimable = await idsClaimableForDraft(rows, opts);
  if (claimable.length === 0) return;
  await db.upload.updateMany({
    where: {
      id: { in: claimable },
      ruleId: null,
      AND: [
        { OR: [{ draftId: null }, { draftId: opts.draftId }] },
        { OR: [{ userId: opts.userId }, { userId: null }] },
      ],
    },
    data: {
      draftId: opts.draftId,
      userId: opts.userId,
    },
  });
}

export async function linkUploadsToDraft(
  opts: Omit<DraftUploads, "linkUploadIds">,
): Promise<void> {
  try {
    await claimUploadsForDraft(prisma, opts);
  } catch (err) {
    logger.warn("[uploads] failed to link uploads to draft", opts.draftId, err);
  }
}
