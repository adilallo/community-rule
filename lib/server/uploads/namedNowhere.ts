import { Prisma } from "@prisma/client";

/**
 * True for a row of "Upload" that no Rule, draft or login link names. A file
 * has one link, but a copy of a Rule can show it too: only the saved text says
 * who still needs it. Hold `lockUploads`, or a save under way is not seen.
 */
export const isNamedNowhere = Prisma.sql`
  "id" NOT IN (
    SELECT lower(named[1])
    FROM (
      SELECT "document"::text AS body FROM "PublishedRule"
      UNION ALL SELECT "payload"::text FROM "RuleDraft"
      UNION ALL SELECT "draftPayload"::text FROM "MagicLinkToken"
    ) AS saved,
    LATERAL regexp_matches(saved.body, '/api/uploads/([0-9a-f-]{36})', 'gi') AS named
  )`;
