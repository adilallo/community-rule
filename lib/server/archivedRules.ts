import {
  isArchivedRuleId,
  type ArchivedModule,
  type ArchivedRule,
} from "../archivedRule";
import { prisma } from "./db";
import { isDatabaseConfigured } from "./env";

/** Null for every Rule that cannot be read, so that nothing tells them apart. */
export async function getArchivedRule(
  id: string,
): Promise<ArchivedRule | null> {
  if (!isArchivedRuleId(id) || !isDatabaseConfigured()) return null;
  const rule = await prisma.archivedRule.findFirst({
    where: { id, removedAt: null },
    select: { id: true, title: true, summary: true, modules: true },
  });
  // Only the import writes this column.
  return rule && { ...rule, modules: rule.modules as ArchivedModule[] };
}
