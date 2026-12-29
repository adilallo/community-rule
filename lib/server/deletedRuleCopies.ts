import { Prisma, type PrismaClient } from "@prisma/client";
import { logger } from "../logger";
import { DELETED_RULE_COPY_TTL_MS } from "../privacyRetention";
import { deletedRuleCopyUrl } from "../sharePaths";
import { originFromHost } from "../siteMetadata";
import { deletedRuleCopyToken } from "./deletedRuleCopyToken";
import { getSessionPepper } from "./env";
import {
  INVITED_ROW_SELECT,
  copyAddress,
  isInviteOnItsWay,
  rowsOwedACopy,
} from "./invitedReaders";
import { sendDeletedRuleEmail } from "./mail";
import { mailFailure, type MailFailure } from "./mailFailure";
import { changeInvitations } from "./ruleLock";
import { deleteFreedFiles, letGoOfFiles } from "./uploads/deleteWithFiles";

const SCOPE = "deletedRuleCopies";
const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
/** The job runs every hour, so a full hour would make it skip every other run. */
const EARLY_MS = 5 * MINUTE_MS;
const MAX_REFUSED_WAIT_HOURS = 24;
const SENDS_AT_ONCE = 5;
const REMOVE_ATTEMPTS = 3;

const WAITING_ROW_SELECT = {
  ...INVITED_ROW_SELECT,
  copyTryAt: true,
  copyRefusals: true,
} as const;

/** Only the place on the list: what the row says can change until its turn. */
type Waiting = { id: string; ruleId: string };

export type DeletedRuleCopiesResult = { sent: number; failed: number };

const afterHours = (hours: number) =>
  new Date(Date.now() + hours * HOUR_MS - EARLY_MS);

function message(err: unknown): string {
  return err instanceof Error ? err.message : "failed";
}

/**
 * Gives the address to mail now and keeps other senders off it, or `null` when
 * there is nothing to mail. Reads the person again: the mails ahead of theirs
 * take time, and their address or their account can change meanwhile.
 */
async function claimCopy(
  db: PrismaClient,
  { id, ruleId }: Waiting,
): Promise<string | null> {
  return changeInvitations(db, ruleId, async (tx) => {
    const rows = await tx.ruleStakeholder.findMany({
      where: { ruleId },
      select: WAITING_ROW_SELECT,
    });
    const row = rows.find((one) => one.id === id);
    if (!row || isInviteOnItsWay(row)) return null;
    const owed = await rowsOwedACopy(tx, [row]);
    if (owed.length === 0) {
      await tx.ruleStakeholder.deleteMany({ where: { id } });
      return null;
    }
    const to = copyAddress(row);
    const now = new Date();
    // Also when it is another row's turn: an account can come to be on the list
    // twice, and the mail for one row settles both.
    const isTaken = rows.some(
      (one) => copyAddress(one) === to && one.copyTryAt && one.copyTryAt > now,
    );
    if (isTaken) return null;
    await tx.ruleStakeholder.updateMany({
      where: { id },
      data: { copyTryAt: afterHours(1) },
    });
    return to;
  });
}

/**
 * Ends the access of the person whose mail went out to `to`. Someone who
 * changed their address during that mail stays and gets one there as well. The
 * PDF has to stay for as long as the link in the mail.
 */
async function settleSent(
  db: PrismaClient,
  { ruleId }: Waiting,
  to: string,
  linkEndsAt: Date,
): Promise<void> {
  for (let attempt = 1; ; attempt += 1) {
    try {
      await changeInvitations(db, ruleId, async (tx) => {
        await tx.deletedRuleCopy.updateMany({
          where: { ruleId, expiresAt: { lt: linkEndsAt } },
          data: { expiresAt: linkEndsAt },
        });
        const rows = await tx.ruleStakeholder.findMany({
          where: { ruleId },
          select: INVITED_ROW_SELECT,
        });
        const done = rows.filter((row) => copyAddress(row) === to);
        await tx.ruleStakeholder.deleteMany({
          where: { id: { in: done.map((row) => row.id) } },
        });
      });
      return;
    } catch (err) {
      if (attempt === REMOVE_ATTEMPTS) throw err;
    }
  }
}

/** Says when to try again. A failure at an address they left says nothing. */
async function settleFailed(
  db: PrismaClient,
  { id, ruleId }: Waiting,
  to: string,
  failure: MailFailure,
): Promise<void> {
  await changeInvitations(db, ruleId, async (tx) => {
    const row = await tx.ruleStakeholder.findUnique({
      where: { id },
      select: WAITING_ROW_SELECT,
    });
    if (!row || copyAddress(row) !== to) return;
    await tx.ruleStakeholder.updateMany({
      where: { id },
      data:
        failure === "refused"
          ? {
              copyRefusals: { increment: 1 },
              copyTryAt: afterHours(
                Math.min(MAX_REFUSED_WAIT_HOURS, 2 ** row.copyRefusals),
              ),
            }
          : { copyTryAt: null },
    });
  });
}

/** Gives the end of the link in this mail: 30 days from now, as it promises. */
async function sendCopy(
  db: PrismaClient,
  ruleId: string,
  to: string,
  origin: string,
  pepper: string,
): Promise<Date> {
  const endsAt = Date.now() + DELETED_RULE_COPY_TTL_MS;
  const copy = await db.deletedRuleCopy.findUniqueOrThrow({
    where: { ruleId },
    select: { id: true, title: true, filename: true, pdf: true },
  });
  await sendDeletedRuleEmail({
    to,
    origin,
    communityName: copy.title,
    pdfUrl: deletedRuleCopyUrl(
      origin,
      copy.id,
      endsAt,
      deletedRuleCopyToken(copy.id, endsAt, pepper),
    ),
    pdf: { filename: copy.filename, content: copy.pdf },
  });
  return new Date(endsAt);
}

/**
 * Mails the PDF to everyone who waits for one, and ends the access of each
 * person whose mail the mail server took. Safe to run twice at once.
 */
export async function sendDeletedRuleCopies(
  db: PrismaClient,
  opts: { ruleIds?: string[]; origin?: string } = {},
): Promise<DeletedRuleCopiesResult> {
  const result: DeletedRuleCopiesResult = { sent: 0, failed: 0 };
  const origin = opts.origin ?? originFromHost(null);
  const pepper = getSessionPepper();
  const now = new Date();
  const rows: Waiting[] = await db.ruleStakeholder.findMany({
    where: {
      rule: { deletingSince: { not: null } },
      ...(opts.ruleIds ? { ruleId: { in: opts.ruleIds } } : {}),
      OR: [{ copyTryAt: null }, { copyTryAt: { lte: now } }],
    },
    select: { id: true, ruleId: true },
    orderBy: { invitedAt: "asc" },
  });

  let mailIsDown = false;
  const next = rows[Symbol.iterator]();

  async function work(): Promise<void> {
    for (const row of next) {
      if (mailIsDown) return;
      const to = await claimCopy(db, row);
      if (!to) continue;
      let linkEndsAt: Date;
      try {
        linkEndsAt = await sendCopy(db, row.ruleId, to, origin, pepper);
      } catch (err) {
        result.failed += 1;
        const failure = mailFailure(err);
        if (failure === "down") mailIsDown = true;
        logger.warn({
          scope: SCOPE,
          ruleId: row.ruleId,
          failure,
          code: (err as { responseCode?: number }).responseCode,
        });
        await settleFailed(db, row, to, failure);
        continue;
      }
      result.sent += 1;
      await settleSent(db, row, to, linkEndsAt);
    }
  }

  const workers = await Promise.allSettled(
    Array.from({ length: SENDS_AT_ONCE }, work),
  );
  for (const worker of workers) {
    if (worker.status === "rejected") {
      logger.error({ scope: SCOPE, message: message(worker.reason) });
    }
  }
  return result;
}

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
  });
  for (const { id } of rules) {
    try {
      const uploads = await db.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT "id" FROM "PublishedRule" WHERE "id" = ${id} FOR UPDATE`;
        const waiting = await tx.ruleStakeholder.count({
          where: { ruleId: id },
        });
        if (waiting > 0) return [];
        const found = await letGoOfFiles(
          tx,
          Prisma.sql`"ruleId" = ${id}`,
        );
        await tx.publishedRule.deleteMany({ where: { id } });
        return found;
      });
      await deleteFreedFiles(db, uploads);
    } catch (err) {
      logger.error({ scope: SCOPE, ruleId: id, message: message(err) });
    }
  }
}

/** Starts the mails and does not wait: nothing the owner sees depends on them. */
export function startDeletedRuleCopies(
  db: PrismaClient,
  ruleIds: string[],
  origin: string,
): void {
  if (ruleIds.length === 0) return;
  void sendDeletedRuleCopies(db, { ruleIds, origin })
    .then(() => finishRuleDeletions(db, ruleIds))
    .catch((err) => {
      logger.error({ scope: SCOPE, message: message(err) });
    });
}

/** What the hourly job runs: every PDF that is due, then what is finished. */
export async function sendDueDeletedRuleCopies(
  db: PrismaClient,
): Promise<
  DeletedRuleCopiesResult & { waitingRules: number; waitingPeople: number }
> {
  const result = await sendDeletedRuleCopies(db);
  await finishRuleDeletions(db);
  const waiting = await db.publishedRule.findMany({
    where: { deletingSince: { not: null } },
    select: { id: true, _count: { select: { stakeholders: true } } },
  });
  const waitingPeople = waiting.reduce(
    (sum, rule) => sum + rule._count.stakeholders,
    0,
  );
  if (waiting.length > 0) {
    logger.error({
      scope: SCOPE,
      message: "Deleted Rules are still here because people wait for their PDF",
      ruleIds: waiting.map((rule) => rule.id),
      waitingPeople,
    });
  }
  return { ...result, waitingRules: waiting.length, waitingPeople };
}
