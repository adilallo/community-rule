import { Prisma } from "@prisma/client";
import { logger } from "../logger";
import { prisma } from "./db";

/** 19 January 2027 at midnight in Denver. */
const DEFAULT_START = "2027-01-19T00:00:00-07:00";
const HAS_TIME_AND_ZONE = /T\d{2}:\d{2}.*(Z|[+-]\d{2}:\d{2})$/;
/** Nobody waits longer than this for a count. It goes on by itself. */
const MAX_WAIT_MS = 1_000;

type Total = "started" | "saveLinks" | "finished" | "firstInvited";

export type WeeklyCounts = Record<Total, number> & {
  /** The Monday, as `YYYY-MM-DD`. */
  weekStart: string;
};

/**
 * Nothing is counted before this, because the staging database, with its test
 * Rules, becomes the live one. `WEEKLY_COUNTS_START` moves it.
 */
export function weeklyCountsStart(): Date {
  const raw = process.env.WEEKLY_COUNTS_START?.trim();
  // Without a zone the server would read it as UTC, seven hours early.
  if (raw && HAS_TIME_AND_ZONE.test(raw) && !Number.isNaN(Date.parse(raw))) {
    return new Date(raw);
  }
  return new Date(DEFAULT_START);
}

function utcTimestamp(at: Date): Prisma.Sql {
  return Prisma.sql`(${at.toISOString()}::timestamptz AT TIME ZONE 'UTC')`;
}

/** The Monday in Denver of a stored time, which Postgres keeps in UTC. */
function weekOf(timestamp: Prisma.Sql): Prisma.Sql {
  return Prisma.sql`date_trunc('week', ${timestamp} AT TIME ZONE 'UTC' AT TIME ZONE 'America/Denver')::date`;
}

/** Adds 1 for every row in `weeks`, in one statement so none can be lost. */
function addOne(total: Total, weeks: Prisma.Sql): Prisma.Sql {
  const column = Prisma.raw(`"${total}"`);
  return Prisma.sql`
    INSERT INTO "WeeklyCount" ("weekStart", ${column}) ${weeks}
    ON CONFLICT ("weekStart")
    DO UPDATE SET ${column} = "WeeklyCount".${column} + 1`;
}

/**
 * A total is never worth a failed Finish, save link or invitation: this does
 * not throw. The log says which total and what kind of error, but not the
 * error's text, which could name a Rule or an address.
 */
async function count(total: Total, add: () => Promise<unknown>): Promise<void> {
  if (Date.now() < weeklyCountsStart().getTime()) return;
  const added = (async () => {
    try {
      await add();
    } catch (err) {
      logger.error({
        scope: "weeklyCounts",
        message: "One event is missing from this total",
        total,
        error: err instanceof Error ? err.name : "unknown",
        code: (err as { code?: unknown } | null)?.code,
      });
    }
  })();
  let timer: ReturnType<typeof setTimeout> | undefined;
  await Promise.race([
    added,
    new Promise((resolve) => {
      timer = setTimeout(resolve, MAX_WAIT_MS);
    }),
  ]);
  clearTimeout(timer);
}

export function countStartedRule(): Promise<void> {
  return count("started", () =>
    prisma.$executeRaw(
      addOne(
        "started",
        Prisma.sql`SELECT ${weekOf(utcTimestamp(new Date()))}, 1`,
      ),
    ),
  );
}

export function countSaveLink(isFirst: () => Promise<boolean>): Promise<void> {
  return count("saveLinks", async () => {
    if (!(await isFirst())) return;
    await prisma.$executeRaw(
      addOne(
        "saveLinks",
        Prisma.sql`SELECT ${weekOf(utcTimestamp(new Date()))}, 1`,
      ),
    );
  });
}

/**
 * Call it once the Rule is stored, not in the same transaction: there, a
 * failed count would take the Rule with it. Wait for it before any invitation
 * goes out, because {@link countFirstInvite} looks for the mark it leaves.
 */
export function countFinishedRule(ruleId: string): Promise<void> {
  return count("finished", () =>
    // Raw, so `updatedAt` stays: the page compares it before saving an edit.
    prisma.$executeRaw(Prisma.sql`
      WITH rule AS (
        UPDATE "PublishedRule" SET "awaitsFirstInvite" = true
        WHERE "id" = ${ruleId} AND NOT "awaitsFirstInvite"
          AND "createdAt" >= ${utcTimestamp(weeklyCountsStart())}
        RETURNING "createdAt"
      )
      ${addOne("finished", Prisma.sql`SELECT ${weekOf(Prisma.sql`"createdAt"`)}, 1 FROM rule`)}`),
  );
}

/** Belongs to the week the Rule was finished, so it is a share of that week. */
export function countFirstInvite(stakeholderId: string): Promise<void> {
  return count("firstInvited", () =>
    prisma.$executeRaw(Prisma.sql`
      WITH rule AS (
        UPDATE "PublishedRule" SET "awaitsFirstInvite" = false
        WHERE "id" = (
            SELECT "ruleId" FROM "RuleStakeholder" WHERE "id" = ${stakeholderId}
          )
          AND "awaitsFirstInvite"
          AND "createdAt" >= ${utcTimestamp(new Date())} - interval '7 days'
        RETURNING "createdAt"
      )
      ${addOne("firstInvited", Prisma.sql`SELECT ${weekOf(Prisma.sql`"createdAt"`)}, 1 FROM rule`)}`),
  );
}

/** Every week since the start, newest first, also the ones without an event. */
export function loadWeeklyCounts(): Promise<WeeklyCounts[]> {
  return prisma.$queryRaw<WeeklyCounts[]>(Prisma.sql`
    SELECT to_char(week, 'YYYY-MM-DD') AS "weekStart",
      coalesce("started", 0) AS "started",
      coalesce("saveLinks", 0) AS "saveLinks",
      coalesce("finished", 0) AS "finished",
      coalesce("firstInvited", 0) AS "firstInvited"
    FROM generate_series(
      ${weekOf(utcTimestamp(weeklyCountsStart()))}::timestamp,
      ${weekOf(utcTimestamp(new Date()))}::timestamp,
      interval '7 days'
    ) AS week
    LEFT JOIN "WeeklyCount" ON "WeeklyCount"."weekStart" = week::date
    WHERE ${new Date().toISOString()}::timestamptz >= ${weeklyCountsStart().toISOString()}::timestamptz
    ORDER BY week DESC`);
}
