import type { PrismaClient } from "@prisma/client";
import { logger } from "../logger";
import { reportWaiting } from "./deletedRuleReport";
import {
  sendDeletedRuleCopies,
  type DeletedRuleCopiesResult,
} from "./deletedRuleSender";
import { finishRuleDeletions } from "./finishRuleDeletions";

/** Downloads wait while the app makes a PDF, so the hourly job makes the rest. */
const APP_PDFS = 3;

/** On the process, because each route can be built with its own copy of this file. */
const app = globalThis as unknown as {
  deletedRuleCopies?: { ruleIds: Set<string>; running: boolean };
};

/** Starts the mails and does not wait: nothing the owner sees depends on them. */
export function startDeletedRuleCopies(
  db: PrismaClient,
  ruleIds: string[],
  origin: string,
): void {
  const sender = (app.deletedRuleCopies ??= {
    ruleIds: new Set(),
    running: false,
  });
  for (const id of ruleIds) sender.ruleIds.add(id);
  if (sender.running) return;
  sender.running = true;
  void (async () => {
    try {
      while (sender.ruleIds.size > 0) {
        const next = [...sender.ruleIds];
        sender.ruleIds.clear();
        await sendDeletedRuleCopies(db, {
          ruleIds: next,
          origin,
          limits: { pdfs: APP_PDFS },
        });
      }
    } catch (err) {
      logger.error({
        scope: "deletedRuleCopies",
        message: err instanceof Error ? err.message : "failed",
      });
    } finally {
      sender.running = false;
    }
  })();
}

/**
 * What the hourly job runs: every PDF that is due, then what is finished, then
 * one line on who still waits. `needsAttention` is for the exit code.
 */
export async function sendDueDeletedRuleCopies(
  db: PrismaClient,
): Promise<DeletedRuleCopiesResult & { needsAttention: boolean }> {
  // Not at the top: the app has this file too and makes no PDF itself.
  const { makeRulePdf } = await import("./rulePdf");
  // The job ends soon after, and its memory with it.
  const result = await sendDeletedRuleCopies(db, { makePdf: makeRulePdf });
  await finishRuleDeletions(db);
  return { ...result, needsAttention: await reportWaiting(db, result) };
}
