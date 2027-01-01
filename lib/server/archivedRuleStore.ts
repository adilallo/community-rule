import type { PrismaClient } from "@prisma/client";
import type { ArchivedRule } from "../archivedRule";

const LONGEST_IMPORT_MS = 10 * 60 * 1000;
/** A file much shorter than the last one is more likely a broken file. */
const SMALLEST_SHARE = 0.8;

export type ImportResult = {
  added: number;
  changed: number;
  unchanged: number;
  /** In the table, no longer in the file. */
  gone: number;
  /** In the file, but taken off the site with {@link removeArchivedRule}. */
  removedEarlier: number;
};

class OnlyChecked extends Error {
  constructor(readonly result: ImportResult) {
    super();
  }
}

/**
 * Makes the archive hold the Rules in the file, in one database step: whatever
 * goes wrong, the old ones stay. A Rule removed earlier stays removed, whatever
 * the file says. With `check` the step is undone at its end.
 */
export async function saveArchivedRules(
  prisma: PrismaClient,
  rules: ArchivedRule[],
  {
    allowSmaller = false,
    check = false,
  }: { allowSmaller?: boolean; check?: boolean } = {},
): Promise<ImportResult> {
  if (rules.length === 0) throw new Error("The file has no public Rules.");
  try {
    return await prisma.$transaction(
      async (tx) => {
        const [{ free }] = await tx.$queryRaw<Array<{ free: boolean }>>`
          SELECT pg_try_advisory_xact_lock(hashtext('archived rules')) AS free`;
        if (!free) throw new Error("Another import is running.");

        const stored = await tx.archivedRule.findMany({
          select: { id: true, removedAt: true },
        });
        const removed = new Set(
          stored.filter((rule) => rule.removedAt).map((rule) => rule.id),
        );
        const readable = stored.length - removed.size;
        const wanted = rules.filter((rule) => !removed.has(rule.id));
        if (!allowSmaller && wanted.length < readable * SMALLEST_SHARE) {
          throw new Error(
            `The file has ${wanted.length} Rules to show, the site ${readable}. Rules removed earlier are not counted. Add --allow-smaller if that is right.`,
          );
        }

        const written = await tx.$queryRaw<Array<{ added: boolean }>>`
          INSERT INTO "ArchivedRule" AS old (id, title, summary, modules)
          SELECT id, title, summary, modules::jsonb FROM unnest(
            ${wanted.map((rule) => rule.id)}::text[],
            ${wanted.map((rule) => rule.title)}::text[],
            ${wanted.map((rule) => rule.summary)}::text[],
            ${wanted.map((rule) => JSON.stringify(rule.modules))}::text[]
          ) AS new (id, title, summary, modules)
          ON CONFLICT (id) DO UPDATE SET
            title = excluded.title,
            summary = excluded.summary,
            modules = excluded.modules
          WHERE old."removedAt" IS NULL
            AND (old.title, old.summary, old.modules)
              IS DISTINCT FROM (excluded.title, excluded.summary, excluded.modules)
          RETURNING (xmax = 0) AS added`;
        const { count: gone } = await tx.archivedRule.deleteMany({
          where: {
            removedAt: null,
            id: { in: missingFrom(wanted, stored) },
          },
        });

        const added = written.filter((row) => row.added).length;
        const result = {
          added,
          changed: written.length - added,
          unchanged: wanted.length - written.length,
          gone,
          removedEarlier: rules.length - wanted.length,
        };
        if (check) throw new OnlyChecked(result);
        return result;
      },
      { maxWait: 10_000, timeout: LONGEST_IMPORT_MS },
    );
  } catch (error) {
    if (error instanceof OnlyChecked) return error.result;
    throw error;
  }
}

function missingFrom(rules: ArchivedRule[], stored: { id: string }[]) {
  const ids = new Set(rules.map((rule) => rule.id));
  return stored.map((rule) => rule.id).filter((id) => !ids.has(id));
}

/**
 * Empties a Rule and keeps its number, so that no later import brings it back.
 * Returns whether it could be read until now.
 */
export async function removeArchivedRule(
  prisma: PrismaClient,
  id: string,
): Promise<boolean> {
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`
      SELECT pg_advisory_xact_lock(hashtext('archived rules'))`;
    const before = await tx.archivedRule.findUnique({ where: { id } });
    if (before?.removedAt) return false;
    const empty = {
      title: "",
      summary: "",
      modules: [],
      removedAt: new Date(),
    };
    await tx.archivedRule.upsert({
      where: { id },
      create: { id, ...empty },
      update: empty,
    });
    return before !== null;
  });
}
