import type { Prisma } from "@prisma/client";
import { prisma } from "./db";

/**
 * Throws when the row cannot be written. Do not catch it and carry on: an admin
 * must not see or change a private Rule without a record. Pass `db` to save the
 * row in the same transaction as the change it records.
 */
export async function logAdminRuleRead(opts: {
  ruleId: string;
  adminEmail: string;
  adminUserId: string | null;
  path: string;
  db?: Prisma.TransactionClient;
}): Promise<void> {
  await (opts.db ?? prisma).adminRuleReadLog.create({
    data: {
      ruleId: opts.ruleId,
      adminEmail: opts.adminEmail.trim().toLowerCase(),
      adminUserId: opts.adminUserId,
      path: opts.path.slice(0, 500),
    },
  });
}
