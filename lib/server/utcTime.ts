import { Prisma } from "@prisma/client";

/** For raw SQL, as Postgres keeps our times: in UTC and without a zone. */
export function utcTime(at: Date): Prisma.Sql {
  return Prisma.sql`(${at.toISOString()}::timestamptz AT TIME ZONE 'UTC')`;
}
