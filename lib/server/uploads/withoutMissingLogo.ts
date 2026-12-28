import type { Prisma } from "@prisma/client";
import { extractUploadIdsFromUnknown } from "./extractUploadIds";

/**
 * A Rule may not be saved with a logo that has been deleted. Only a missing row
 * counts: a file this person cannot read may still be there.
 *
 * Without `holdUploads` in the same transaction, only `logoRemoved: true` is
 * final. The file can still be deleted before the save.
 */
export async function withoutMissingLogo<T>(
  db: Prisma.TransactionClient,
  document: T,
): Promise<{ document: T; logoRemoved: boolean }> {
  const kept = { document, logoRemoved: false };
  if (!document || typeof document !== "object") return kept;
  const { communityAvatarUrl, ...rest } = document as Record<string, unknown>;
  if (
    typeof communityAvatarUrl !== "string" ||
    !communityAvatarUrl.trim().startsWith("/api/uploads/")
  ) {
    return kept;
  }
  const [id] = extractUploadIdsFromUnknown(communityAvatarUrl);
  if (!id) return kept;
  const row = await db.upload.findUnique({
    where: { id },
    select: { id: true },
  });
  return row ? kept : { document: rest as T, logoRemoved: true };
}
