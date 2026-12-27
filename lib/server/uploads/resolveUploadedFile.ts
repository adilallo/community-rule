import { constants as fsConstants } from "node:fs";
import { access } from "node:fs/promises";
import path from "node:path";
import { getUploadRootFromEnv } from "./uploadRoot";
import { isValidUploadFileId } from "./uploadConstants";

export type ResolvedUploadFile = {
  absolutePath: string;
  /** MIME inferred from extension (no sidecar file in v1). */
  contentType: string;
};

export const KNOWN_EXTENSIONS = [
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
  ".gif",
  ".pdf",
  ".bin",
] as const;

function contentTypeForFilename(fileName: string): string {
  const ext = path.extname(fileName).toLowerCase();
  switch (ext) {
    case ".jpg":
    case ".jpeg":
      return "image/jpeg";
    case ".png":
      return "image/png";
    case ".webp":
      return "image/webp";
    case ".gif":
      return "image/gif";
    case ".pdf":
      return "application/pdf";
    default:
      return "application/octet-stream";
  }
}

/**
 * Resolves `id` (UUID stem) to `{id}{ext}` under UPLOAD_ROOT without listing
 * the folder.
 */
export async function resolveUploadedFileById(
  id: string,
): Promise<ResolvedUploadFile | null> {
  if (!isValidUploadFileId(id)) return null;
  const root = getUploadRootFromEnv();
  if (!root) return null;

  for (const ext of KNOWN_EXTENSIONS) {
    const fileName = `${id}${ext}`;
    const absolutePath = path.join(root, fileName);
    try {
      await access(absolutePath, fsConstants.R_OK);
      return {
        absolutePath,
        contentType: contentTypeForFilename(fileName),
      };
    } catch {
      continue;
    }
  }
  return null;
}
