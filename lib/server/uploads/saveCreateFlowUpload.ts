import { rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { logger } from "../../logger";
import { prisma } from "../db";
import { recordWithinRoom } from "./accountRoom";
import type { CreateFlowUploadPurpose } from "./uploadConstants";
import { extensionForMime } from "./uploadConstants";
import { ensureUploadRootExists, getUploadRootFromEnv } from "./uploadRoot";
import { stripImageMetadata } from "./stripImageMetadata";
import {
  validateCreateFlowUploadBytes,
  type CreateFlowUploadValidationReason,
} from "../../create/createFlowUploadValidation";

export type SaveCreateFlowUploadResult = {
  /** Filename stem (UUID) without extension — used in GET URL. */
  id: string;
  /** Full relative URL path for clients, e.g. `/api/uploads/abc`. */
  urlPath: string;
  mimeType: string;
  byteLength: number;
};

export type SaveCreateFlowUploadFailure = {
  error: "misconfigured" | "validation" | "noRoom";
  reason?: CreateFlowUploadValidationReason;
};

/**
 * Writes bytes under `UPLOAD_ROOT/{id}{ext}` and returns a stable app URL path.
 * Trusts sniffed bytes, not the client-declared MIME type.
 *
 * @throws When the file cannot be written or recorded. It is not kept then:
 * nothing would lead to a file without a row, so it would stay for good.
 */
export async function saveCreateFlowUpload(params: {
  purpose: CreateFlowUploadPurpose;
  buffer: Buffer;
  userId?: string | null;
}): Promise<SaveCreateFlowUploadResult | SaveCreateFlowUploadFailure> {
  const root = getUploadRootFromEnv();
  if (!root) {
    return { error: "misconfigured" };
  }

  const { purpose, buffer } = params;
  const validated = validateCreateFlowUploadBytes(purpose, buffer);
  if (validated.ok === false) {
    return { error: "validation", reason: validated.reason };
  }

  const stripped = stripImageMetadata(buffer, validated.mimeType);
  const id = randomUUID();
  const ext = extensionForMime(validated.mimeType);
  const fileName = `${id}${ext}`;
  const absolutePath = path.join(root, fileName);

  await ensureUploadRootExists(root);
  const { userId } = params;
  const upload = {
    id,
    mimeType: validated.mimeType,
    byteLength: stripped.length,
    purpose,
  };
  let isRecorded = false;
  try {
    await writeFile(absolutePath, stripped, { mode: 0o644 });
    if (userId) {
      isRecorded = await recordWithinRoom({ ...upload, userId });
    } else {
      await prisma.upload.create({ data: upload });
      isRecorded = true;
    }
  } finally {
    if (!isRecorded) {
      await rm(absolutePath, { force: true }).catch((err) => {
        logger.warn("[uploads] failed to remove unrecorded file", id, err);
      });
    }
  }
  if (!isRecorded) return { error: "noRoom" };

  return {
    id,
    urlPath: `/api/uploads/${id}`,
    mimeType: validated.mimeType,
    byteLength: stripped.length,
  };
}
