/**
 * Send the PDFs of deleted Rules that people still wait for, then the 48-hour
 * print follow-up to pen-holders whose Rule is due.
 *
 * Usage (from repo root):
 *   node --env-file=.env --import tsx scripts/send-rule-follow-up.ts
 *
 * Cloudron runs the bundled copy hourly. Does not import Next request
 * helpers.
 */
import { prisma } from "../lib/server/db";
import { sendDueDeletedRuleCopies } from "../lib/server/deletedRuleCopies";
import { sendDueRuleFollowUpEmails } from "../lib/server/ruleFollowUp";

function print(scope: string, result: object) {
  console.log(
    JSON.stringify(
      { scope, now: new Date().toISOString(), ...result },
      null,
      2,
    ),
  );
}

async function main() {
  // The print follow-up has no limit on its time, and a run that takes too long
  // is stopped. So this comes first, with its report and its exit code.
  try {
    const result = await sendDueDeletedRuleCopies(prisma);
    if (result.needsAttention) process.exitCode = 1;
    print("deletedRuleCopies", result);
  } catch (err) {
    console.error(err);
    process.exitCode = 1;
  }
  try {
    print("ruleFollowUp", await sendDueRuleFollowUpEmails(prisma));
  } catch (err) {
    console.error(err);
    process.exitCode = 1;
  }
}

// Ends with `process.exitCode`, also when a mail left its connection open.
void main().finally(() => process.exit());
