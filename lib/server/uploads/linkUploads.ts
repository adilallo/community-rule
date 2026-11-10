import { logger } from "../../logger";
import { prisma } from "../db";
import { extractUploadIdsFromUnknown } from "./extractUploadIds";

export async function linkUploadsToRule(opts: {
  ruleId: string;
  document: unknown;
  userId: string | null;
}): Promise<void> {
  const ids = extractUploadIdsFromUnknown(opts.document);
  if (ids.length === 0) return;
  try {
    await prisma.upload.updateMany({
      where: { id: { in: ids } },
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

export async function linkUploadsToDraft(opts: {
  draftId: string;
  payload: unknown;
  userId: string;
}): Promise<void> {
  const ids = extractUploadIdsFromUnknown(opts.payload);
  if (ids.length === 0) return;
  try {
    await prisma.upload.updateMany({
      where: { id: { in: ids }, ruleId: null },
      data: {
        draftId: opts.draftId,
        userId: opts.userId,
      },
    });
  } catch (err) {
    logger.warn("[uploads] failed to link uploads to draft", opts.draftId, err);
  }
}
