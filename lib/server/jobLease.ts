import type { PrismaClient } from "@prisma/client";

type Db = Pick<PrismaClient, "$executeRaw" | "$queryRaw">;

/**
 * Gives the job to `holder` for `ms`, or for that much longer. Gives how much
 * the job did in this clock hour, whoever held it, or `null` when somebody else
 * has it. A holder that was stopped halfway gives nothing back, so call this
 * again before each step, and stop on `null`.
 *
 * Goes by the database's clock: the app and the scheduled jobs are separate
 * processes.
 */
export async function holdLease(
  db: Db,
  { name, holder, ms }: { name: string; holder: string; ms: number },
): Promise<{ doneThisHour: number } | null> {
  const [held] = await db.$queryRaw<{ doneThisHour: number }[]>`
    INSERT INTO "JobLease" AS lease ("name", "holder", "endsAt")
    VALUES (${name}, ${holder}, now() + ${ms}::int * interval '1 millisecond')
    ON CONFLICT ("name") DO UPDATE
    SET "holder" = EXCLUDED."holder", "endsAt" = EXCLUDED."endsAt"
    WHERE lease."holder" = EXCLUDED."holder" OR lease."endsAt" <= now()
    RETURNING CASE WHEN lease."hour" = date_trunc('hour', now(), 'UTC')
      THEN lease."done" ELSE 0 END AS "doneThisHour"`;
  return held ?? null;
}

/** Adds one to what the job did in this clock hour. */
export async function countInLease(
  db: Db,
  name: string,
  holder: string,
): Promise<void> {
  await db.$executeRaw`
    UPDATE "JobLease" SET
      "done" = CASE WHEN "hour" = date_trunc('hour', now(), 'UTC')
        THEN "done" + 1 ELSE 1 END,
      "hour" = date_trunc('hour', now(), 'UTC')
    WHERE "name" = ${name} AND "holder" = ${holder}`;
}

/** The row stays: it holds the count of this hour. */
export async function endLease(
  db: Db,
  name: string,
  holder: string,
): Promise<void> {
  // Cut, because the column would round it, up to a moment that is yet to come.
  await db.$executeRaw`
    UPDATE "JobLease" SET "endsAt" = date_trunc('milliseconds', now())
    WHERE "name" = ${name} AND "holder" = ${holder}`;
}
