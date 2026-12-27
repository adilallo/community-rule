import type { Prisma } from "@prisma/client";

const UPLOADS_LOCK = 3;

/**
 * For every save that can name an uploaded file: a Rule, a draft or a login
 * link. Without it the daily cleanup deletes a file whose save has not
 * committed yet. Saves do not wait for each other.
 *
 * Take it before a person's own lock (keys 0 and 1). The other way round, two
 * saves and a waiting cleanup can block each other.
 */
export function holdUploads(
  db: Prisma.TransactionClient,
): Prisma.PrismaPromise<number> {
  return db.$executeRaw`SELECT pg_advisory_xact_lock_shared(${UPLOADS_LOCK}::bigint)`;
}

/**
 * For deleting unused files: waits for saves under way and holds up new ones,
 * so keep the transaction short. It takes no person's lock with it. It must be
 * a statement of its own, or the next one still sees the files as they were
 * before the wait.
 */
export function lockUploads(
  db: Prisma.TransactionClient,
): Prisma.PrismaPromise<number> {
  return db.$executeRaw`SELECT pg_advisory_xact_lock(${UPLOADS_LOCK}::bigint)`;
}
