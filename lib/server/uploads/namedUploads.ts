import type { Prisma } from "@prisma/client";

export type NamedUploadReader = {
  $queryRaw: Prisma.TransactionClient["$queryRaw"];
};

/**
 * Of these files, the ones a Rule or a draft still shows. `Upload` holds one
 * link per file, but an older copy of a Rule can show the same picture, and a
 * login link carries a draft before it is saved.
 */
export async function uploadIdsStillNamed(
  db: NamedUploadReader,
  ids: string[],
  exceptRuleIds: string[] = [],
): Promise<Set<string>> {
  if (ids.length === 0) return new Set();
  const rows = await db.$queryRaw<Array<{ id: string }>>`
    SELECT DISTINCT lower(found[1]) AS "id"
    FROM (
      SELECT "document"::text AS body FROM "PublishedRule"
        WHERE NOT ("id" = ANY(${exceptRuleIds}))
      UNION ALL SELECT "payload"::text FROM "RuleDraft"
      UNION ALL SELECT "draftPayload"::text FROM "MagicLinkToken"
    ) AS stored,
    LATERAL regexp_matches(stored.body, '/api/uploads/([0-9a-f-]{36})', 'gi') AS found
    WHERE lower(found[1]) = ANY(${ids})`;
  return new Set(rows.map((row) => row.id));
}
