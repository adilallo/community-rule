import type { Prisma, PrismaClient } from "@prisma/client";
import { logger } from "../logger";
import { originFromHost } from "../siteMetadata";
import { ruleExportMarkdownUrl, ruleExportPdfUrl } from "../sharePaths";
import { getSessionPepper } from "./env";
import { sendRuleFollowUpEmail } from "./mail";
import { ruleExportToken } from "./ruleExportToken";

export const RULE_FOLLOW_UP_AFTER_MS = 48 * 60 * 60 * 1000;
const RULE_FOLLOW_UP_LATE_MS = 72 * 60 * 60 * 1000;
/** Prisma ends a transaction after 5 seconds unless told otherwise. */
const CLAIM_TRANSACTION = { timeout: 30_000, maxWait: 10_000 } as const;

export type RuleFollowUpResult = {
  sent: number;
  failed: number;
  skipped: number;
};

/**
 * Marks the Rule as mailed and gives what its mail says, or `null` when there is
 * nothing to send. Reads all of it again: the mails ahead of this one take time,
 * and the owner, their address or the Rule can change meanwhile. A Rule saved
 * since `updatedAt` waits for the next run.
 */
async function claimFollowUp(
  db: PrismaClient,
  { id, updatedAt }: { id: string; updatedAt: Date },
  due: Prisma.PublishedRuleWhereInput,
  now: Date,
) {
  return db.$transaction(async (tx) => {
    // Waits for a change that is under way, so the read below sees its result.
    await tx.$queryRaw`SELECT "id" FROM "PublishedRule" WHERE "id" = ${id} FOR UPDATE`;
    const rule = await tx.publishedRule.findFirst({
      where: { ...due, id, updatedAt },
      select: {
        title: true,
        exportTokenVersion: true,
        visibility: true,
        createdAt: true,
        _count: { select: { stakeholders: { where: { sendingAt: null } } } },
        user: { select: { email: true } },
      },
    });
    const to = rule?.user?.email?.trim().toLowerCase() ?? "";
    if (!rule || !to.includes("@")) return null;
    // Prisma moves updatedAt on every write, and Profile and the reader's page
    // show it as the last change.
    await tx.publishedRule.update({
      where: { id },
      data: { followUpEmailSentAt: now, updatedAt },
    });
    return { ...rule, to };
  }, CLAIM_TRANSACTION);
}

export async function sendDueRuleFollowUpEmails(
  db: PrismaClient,
  now = new Date(),
): Promise<RuleFollowUpResult> {
  const result: RuleFollowUpResult = { sent: 0, failed: 0, skipped: 0 };
  if (process.env.RULE_FOLLOW_UP_ENABLED !== "true") return result;

  let pepper: string;
  try {
    pepper = getSessionPepper();
  } catch (err) {
    logger.error({
      scope: "ruleFollowUp",
      message: err instanceof Error ? err.message : "SESSION_SECRET missing",
    });
    return result;
  }

  const origin = originFromHost(null);
  const dueBy = new Date(now.getTime() - RULE_FOLLOW_UP_AFTER_MS);

  // Rules finished more than seven days before this mail existed are stamped
  // in the migration. Anything still unsent stays eligible until claimed, so
  // a long scheduler outage does not drop the follow-up.
  const due = {
    followUpEmailSentAt: null,
    userId: { not: null },
    createdAt: { lte: dueBy },
    uneditedCopy: false,
  };
  const rows = await db.publishedRule.findMany({
    where: due,
    select: { id: true, updatedAt: true },
  });

  for (const row of rows) {
    const { id, updatedAt } = row;
    let rule: Awaited<ReturnType<typeof claimFollowUp>>;
    try {
      rule = await claimFollowUp(db, row, due, now);
    } catch (err) {
      // Releases nothing. A run that started at the same moment marks with the
      // same date, and clearing its mark would send that owner a second mail.
      result.failed += 1;
      logger.error({
        scope: "ruleFollowUp",
        message: err instanceof Error ? err.message : "claim failed",
      });
      continue;
    }
    if (!rule) {
      result.skipped += 1;
      continue;
    }

    try {
      const token = ruleExportToken(id, pepper, rule.exportTokenVersion);
      await sendRuleFollowUpEmail({
        to: rule.to,
        origin,
        communityName: rule.title,
        pdfUrl: ruleExportPdfUrl(origin, id, token),
        markdownUrl: ruleExportMarkdownUrl(origin, id, token),
        invited: rule._count.stakeholders > 0,
        linkOn: rule.visibility !== "private",
        late: now.getTime() - rule.createdAt.getTime() > RULE_FOLLOW_UP_LATE_MS,
      });
      result.sent += 1;
    } catch (err) {
      result.failed += 1;
      logger.error({
        scope: "ruleFollowUp",
        message: err instanceof Error ? err.message : "send failed",
      });
      try {
        const claim = { id, followUpEmailSentAt: now };
        const released = await db.publishedRule.updateMany({
          where: { ...claim, updatedAt },
          data: { followUpEmailSentAt: null, updatedAt },
        });
        if (released.count === 0) {
          await db.publishedRule.updateMany({
            where: claim,
            data: { followUpEmailSentAt: null },
          });
        }
      } catch (releaseErr) {
        logger.error({
          scope: "ruleFollowUp",
          message:
            releaseErr instanceof Error
              ? releaseErr.message
              : "claim release failed",
        });
      }
    }
  }

  logger.info({
    scope: "ruleFollowUp",
    sent: result.sent,
    failed: result.failed,
    skipped: result.skipped,
  });
  return result;
}
