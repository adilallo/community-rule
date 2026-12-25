/**
 * Send the 48-hour print follow-up to pen-holders whose Rule is due, and the
 * PDFs of deleted Rules that people still wait for.
 *
 * Usage (from repo root):
 *   node --env-file=.env --import tsx scripts/send-rule-follow-up.ts
 *
 * Cloudron runs the bundled copy hourly. Does not import Next request
 * helpers.
 */
import { PrismaClient } from "@prisma/client";
import { sendDueDeletedRuleCopies } from "../lib/server/deletedRuleCopies";
import { sendDueRuleFollowUpEmails } from "../lib/server/ruleFollowUp";

const prisma = new PrismaClient();

async function main() {
  // One that fails must not keep the other from running.
  const jobs = {
    ruleFollowUp: sendDueRuleFollowUpEmails,
    deletedRuleCopies: sendDueDeletedRuleCopies,
  };
  for (const [scope, job] of Object.entries(jobs)) {
    try {
      const result = await job(prisma);
      console.log(
        JSON.stringify(
          { scope, now: new Date().toISOString(), ...result },
          null,
          2,
        ),
      );
    } catch (err) {
      console.error(err);
      process.exitCode = 1;
    }
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
