import { copyFile, unlink } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { logger } from "../../logger";
import { prisma } from "../db";
import {
  extractUploadIdsFromUnknown,
  rewriteUploadIdsInUnknown,
} from "./extractUploadIds";
import { resolveUploadedFileById } from "./resolveUploadedFile";
import { extensionForMime } from "./uploadConstants";
import { ensureUploadRootExists, getUploadRootFromEnv } from "./uploadRoot";

type SourceUploadRow = {
  id: string;
  mimeType: string;
  byteLength: number;
  purpose: string;
};

type CopiedUpload = { id: string; absolutePath: string };

async function copyOneUpload(opts: {
  row: SourceUploadRow;
  root: string;
  destRuleId: string;
  userId: string;
}): Promise<CopiedUpload | null> {
  const resolved = await resolveUploadedFileById(opts.row.id);
  if (!resolved) {
    logger.warn("[uploads] skip copy; missing file", opts.row.id);
    return null;
  }

  const newId = randomUUID();
  const ext =
    extensionForMime(opts.row.mimeType) || path.extname(resolved.absolutePath);
  const destPath = path.join(opts.root, `${newId}${ext}`);

  try {
    await copyFile(resolved.absolutePath, destPath);
    await prisma.upload.create({
      data: {
        id: newId,
        mimeType: opts.row.mimeType,
        byteLength: opts.row.byteLength,
        purpose: opts.row.purpose,
        userId: opts.userId,
        ruleId: opts.destRuleId,
      },
    });
    return { id: newId, absolutePath: destPath };
  } catch (err) {
    logger.warn("[uploads] failed to copy upload", opts.row.id, err);
    await unlink(destPath).catch(() => undefined);
    return null;
  }
}

/**
 * Give `destRuleId` its own copies of files this document names that belong
 * to `sourceRuleId` or are not linked to any Rule, rewrite paths, and persist
 * the rewritten document. Throws when that save fails, after dropping the
 * copies just made.
 */
export async function copyNamedUploadsForRule(opts: {
  document: unknown;
  sourceRuleId: string;
  destRuleId: string;
  userId: string;
  /** Files the new Rule takes over itself, such as a logo picked for it. */
  except?: string[];
}): Promise<unknown> {
  const ids = extractUploadIdsFromUnknown(opts.document).filter(
    (id) => !opts.except?.includes(id),
  );
  if (ids.length === 0) return opts.document;

  const rows = await prisma.upload.findMany({
    where: {
      id: { in: ids },
      OR: [{ ruleId: opts.sourceRuleId }, { ruleId: null }],
    },
    select: {
      id: true,
      mimeType: true,
      byteLength: true,
      purpose: true,
    },
  });
  if (rows.length === 0) return opts.document;

  const root = getUploadRootFromEnv();
  if (!root) {
    logger.warn("[uploads] skip copy; UPLOAD_ROOT unset");
    return opts.document;
  }
  await ensureUploadRootExists(root);

  const replacements = new Map<string, string>();
  const copies: CopiedUpload[] = [];
  for (const row of rows) {
    const copied = await copyOneUpload({
      row,
      root,
      destRuleId: opts.destRuleId,
      userId: opts.userId,
    });
    if (!copied) continue;
    replacements.set(row.id, copied.id);
    copies.push(copied);
  }
  if (replacements.size === 0) return opts.document;

  const document = rewriteUploadIdsInUnknown(opts.document, replacements);
  try {
    await prisma.publishedRule.update({
      where: { id: opts.destRuleId },
      data: { document: document as Prisma.InputJsonValue },
    });
  } catch (err) {
    logger.warn(
      "[uploads] failed to persist copied upload paths",
      opts.destRuleId,
      err,
    );
    await dropCopies(copies);
    throw err;
  }
  return document;
}

async function dropCopies(copies: CopiedUpload[]): Promise<void> {
  if (copies.length === 0) return;
  await prisma.upload
    .deleteMany({ where: { id: { in: copies.map((copy) => copy.id) } } })
    .catch((err) => {
      logger.warn("[uploads] failed to drop copies after persist error", err);
    });
  await Promise.all(
    copies.map((copy) =>
      unlink(copy.absolutePath).catch((err) => {
        logger.warn("[uploads] failed to remove copy after persist error", err);
      }),
    ),
  );
}
