import { Prisma, type PrismaClient } from "@prisma/client";
import { logger } from "../logger";
import { deleteFreedFiles, letGoOfFiles } from "./uploads/deleteWithFiles";

const RULES_PER_RUN = 100;

/** Deletes each Rule that is being deleted and has nobody waiting any more. */
export async function finishRuleDeletions(
  db: PrismaClient,
  ruleIds?: string[],
): Promise<void> {
  const rules = await db.publishedRule.findMany({
    where: {
      deletingSince: { not: null },
      stakeholders: { none: {} },
      ...(ruleIds ? { id: { in: ruleIds } } : {}),
    },
    select: { id: true },
    orderBy: { deletingSince: "asc" },
    take: RULES_PER_RUN,
  });
  for (const { id } of rules) {
    try {
      const uploads = await db.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT "id" FROM "PublishedRule" WHERE "id" = ${id} FOR UPDATE`;
        const waiting = await tx.ruleStakeholder.count({
          where: { ruleId: id },
        });
        if (waiting > 0) return [];
        const found = await letGoOfFiles(tx, Prisma.sql`"ruleId" = ${id}`);
        await tx.publishedRule.deleteMany({ where: { id } });
        return found;
      });
      await deleteFreedFiles(db, uploads);
    } catch (err) {
      logger.error({
        scope: "deletedRuleCopies",
        ruleId: id,
        message: err instanceof Error ? err.message : "failed",
      });
    }
  }
}
