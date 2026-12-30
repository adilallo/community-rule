import type { Prisma } from "@prisma/client";
import { ACCOUNT_UPLOAD_BYTES } from "../accountCaps";
import { prisma } from "../db";

const ACCOUNT_ROOM_LOCK = 5;

/**
 * Records an uploaded file, unless the account has no room for it. Files on a
 * finished Rule do not count.
 *
 * Without the lock, two uploads at once both find the same room. Its two-number
 * form cannot meet the single-number locks (`uploadsLock.ts`, a person's own
 * lock). It must be a statement of its own, or the sum still misses the file it
 * waited for.
 *
 * @returns False when there is no room. Nothing is recorded then.
 */
export function recordWithinRoom(
  upload: Prisma.UploadUncheckedCreateInput & { userId: string },
): Promise<boolean> {
  const { userId, byteLength } = upload;
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(${ACCOUNT_ROOM_LOCK}::int, hashtext(${userId}))`;
    const { _sum } = await tx.upload.aggregate({
      where: { userId, ruleId: null },
      _sum: { byteLength: true },
    });
    if ((_sum.byteLength ?? 0) + byteLength > ACCOUNT_UPLOAD_BYTES)
      return false;
    await tx.upload.create({ data: upload });
    return true;
  });
}
