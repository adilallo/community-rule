import type { PrismaClient } from "@prisma/client";
import type { PlaceRow } from "./placeList";

const ROWS_PER_INSERT = 1000;
const LONGEST_LOAD_MS = 10 * 60 * 1000;
/** A list much shorter than the last one is more likely a broken file. */
const SMALLEST_SHARE = 0.8;

/**
 * Replaces the place list in one database step: whatever goes wrong, the old
 * list stays in use. A place the new list no longer has keeps its row, because
 * a draft may still hold its number.
 */
export async function savePlaceList(
  prisma: PrismaClient,
  rows: PlaceRow[],
  { allowSmaller = false }: { allowSmaller?: boolean } = {},
): Promise<{ written: number; removed: number }> {
  if (rows.length === 0) throw new Error("The new list is empty.");
  return prisma.$transaction(
    async (tx) => {
      const [{ free }] = await tx.$queryRaw<Array<{ free: boolean }>>`
        SELECT pg_try_advisory_xact_lock(hashtext('place list')) AS free`;
      if (!free) throw new Error("Another load is running.");

      const before = await tx.place.count({ where: { listed: true } });
      if (!allowSmaller && rows.length < before * SMALLEST_SHARE) {
        throw new Error(
          `The new list has ${rows.length} places, the one in use ${before}. Add --allow-smaller if that is right.`,
        );
      }

      await tx.$executeRaw`
        CREATE TEMP TABLE "NewPlace" (LIKE "Place" INCLUDING DEFAULTS) ON COMMIT DROP`;
      for (let from = 0; from < rows.length; from += ROWS_PER_INSERT) {
        const some = rows.slice(from, from + ROWS_PER_INSERT);
        await tx.$executeRaw`
          INSERT INTO "NewPlace" (id, label, name, county, state, country, population, search)
          SELECT * FROM unnest(
            ${some.map((row) => row.id)}::int[],
            ${some.map((row) => row.label)}::text[],
            ${some.map((row) => row.name)}::text[],
            ${some.map((row) => row.county)}::text[],
            ${some.map((row) => row.state)}::text[],
            ${some.map((row) => row.country)}::text[],
            ${some.map((row) => row.population)}::int[],
            ${some.map((row) => row.search)}::text[]
          )`;
      }

      const written = await tx.$executeRaw`
        INSERT INTO "Place" AS old
        SELECT * FROM "NewPlace"
        ON CONFLICT (id) DO UPDATE SET
          label = excluded.label,
          name = excluded.name,
          county = excluded.county,
          state = excluded.state,
          country = excluded.country,
          population = excluded.population,
          search = excluded.search,
          listed = true
        WHERE old IS DISTINCT FROM excluded`;
      const removed = await tx.$executeRaw`
        UPDATE "Place" SET listed = false
        WHERE listed
          AND NOT EXISTS (SELECT 1 FROM "NewPlace" new WHERE new.id = "Place".id)`;
      await tx.$executeRaw`ANALYZE "Place"`;
      return { written, removed };
    },
    { maxWait: 10_000, timeout: LONGEST_LOAD_MS },
  );
}
