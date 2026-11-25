import { copyFile } from "node:fs/promises";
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

async function copyOneUpload(opts: {
  row: SourceUploadRow;
  root: string;
  destRuleId: string;
  userId: string;
}): Promise<string | null> {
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
    return newId;
  } catch (err) {
    logger.warn("[uploads] failed to copy upload", opts.row.id, err);
    return null;
  }
}

/**
 * Give `destRuleId` its own copies of files this document names that belong
 * to `sourceRuleId`, rewrite paths, and persist the rewritten document.
 */
export async function copyNamedUploadsForRule(opts: {
  document: unknown;
  sourceRuleId: string;
  destRuleId: string;
  userId: string;
}): Promise<unknown> {
  const ids = extractUploadIdsFromUnknown(opts.document);
  if (ids.length === 0) return opts.document;

  const rows = await prisma.upload.findMany({
    where: { id: { in: ids }, ruleId: opts.sourceRuleId },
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
  for (const row of rows) {
    const copiedId = await copyOneUpload({
      row,
      root,
      destRuleId: opts.destRuleId,
      userId: opts.userId,
    });
    if (copiedId) replacements.set(row.id, copiedId);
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
  }
  return document;
}
