import type { Prisma, PrismaClient } from "@prisma/client";
import { DELETED_RULE_COPY_TTL_MS } from "../privacyRetention";
import { deleteInvitesOfDeletedRule } from "./deletedRuleInvites";
import {
  INVITED_ROW_SELECT,
  copyAddress,
  hasCopyAddress,
  isInviteOnItsWay,
  rowsOwedACopy,
} from "./invitedReaders";
import type { MailFailure } from "./mailFailure";
import { changeInvitations } from "./ruleLock";

const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
/** The job runs every hour, so a full hour would make it skip every other run. */
const EARLY_MS = 5 * MINUTE_MS;
const MAX_WAIT_HOURS = 24;
const MAX_UNANSWERED_WAIT_DAYS = 7;
/** An address the mail server refuses for this long gets no more tries. */
const REFUSED_FOR_GOOD_MS = 30 * 24 * HOUR_MS;
const SETTLE_ATTEMPTS = 3;

/** 1, 2, 4, 8, 16 and from then on 24 hours, for a PDF as for a mail. */
export function afterTries(tries: number): Date {
  return afterHours(Math.min(MAX_WAIT_HOURS, 2 ** Math.min(tries, 10)));
}

const afterHours = (hours: number) =>
  new Date(Date.now() + hours * HOUR_MS - EARLY_MS);

export type CopyClaim = {
  id: string;
  ruleId: string;
  to: string;
  before: { copyTries: number; copyTryAt: Date | null };
};

/** An account can come to be on the list twice, and one mail settles both. */
function sameAddress(ruleId: string, to: string) {
  return { ruleId, ...hasCopyAddress(to) };
}

/**
 * Gives the address to mail now, or `null` when there is nothing to mail. Reads
 * the person again: the mails ahead of theirs take time, and their address or
 * their account can change meanwhile. The try is written down before it starts,
 * so one that ends the server is not made again at once.
 */
export async function claimCopy(
  db: PrismaClient,
  { id, ruleId }: { id: string; ruleId: string },
): Promise<CopyClaim | null> {
  return changeInvitations(db, ruleId, async (tx) => {
    const row = await tx.ruleStakeholder.findFirst({
      where: { id, ruleId },
      select: { ...INVITED_ROW_SELECT, copyTries: true, copyTryAt: true },
    });
    if (!row || isInviteOnItsWay(row)) return null;
    const owed = await rowsOwedACopy(tx, [row]);
    if (owed.length === 0) {
      await deleteInvitesOfDeletedRule(tx, { id });
      return null;
    }
    const to = copyAddress(row);
    const waits = await tx.ruleStakeholder.count({
      where: { ...sameAddress(ruleId, to), copyTryAt: { gt: new Date() } },
    });
    if (waits > 0) return null;
    const { copyTries, copyTryAt } = row;
    await tx.ruleStakeholder.update({
      where: { id },
      data: { copyTries: copyTries + 1, copyTryAt: afterTries(copyTries) },
    });
    return { id, ruleId, to, before: { copyTries, copyTryAt } };
  });
}

/** The PDF has to stay for as long as the link in a mail that may be out. */
async function keepUntilLinkEnds(
  tx: Prisma.TransactionClient,
  ruleId: string,
  linkEndsAt: Date,
): Promise<void> {
  await tx.deletedRuleCopy.updateMany({
    where: { ruleId, expiresAt: { lt: linkEndsAt } },
    data: { expiresAt: linkEndsAt },
  });
}

/**
 * Ends the access of the person whose mail went out. Someone who changed their
 * address during that mail stays and gets one there as well.
 */
export async function settleSent(
  db: PrismaClient,
  { ruleId, to }: CopyClaim,
  linkEndsAt: Date,
): Promise<void> {
  for (let attempt = 1; ; attempt += 1) {
    try {
      await changeInvitations(db, ruleId, async (tx) => {
        await keepUntilLinkEnds(tx, ruleId, linkEndsAt);
        await deleteInvitesOfDeletedRule(tx, sameAddress(ruleId, to));
      });
      return;
    } catch (err) {
      if (attempt === SETTLE_ATTEMPTS) throw err;
    }
  }
}

/**
 * Says when to try again. A failure at an address they left says nothing. True
 * when there is no next time, because the address was refused for 30 days.
 */
export async function settleFailed(
  db: PrismaClient,
  { id, ruleId, to, before }: CopyClaim,
  {
    failure,
    handedOver,
    linkEndsAt,
  }: { failure: MailFailure; handedOver: boolean; linkEndsAt: Date },
): Promise<boolean> {
  const gaveUp = await changeInvitations(db, ruleId, async (tx) => {
    if (failure === "unanswered") {
      await keepUntilLinkEnds(tx, ruleId, linkEndsAt);
    }
    const row = await tx.ruleStakeholder.findFirst({
      where: { id, ...sameAddress(ruleId, to) },
      select: { copyRefusedSince: true },
    });
    if (!row) return false;
    const now = new Date();
    if (failure === "refused") {
      const since = row.copyRefusedSince ?? now;
      if (now.getTime() - since.getTime() >= REFUSED_FOR_GOOD_MS) {
        // No link code to keep: the Rule was deleted before the first refusal,
        // so that code's 30 days are over too.
        await tx.ruleStakeholder.deleteMany({ where: sameAddress(ruleId, to) });
        return true;
      }
      await tx.ruleStakeholder.update({
        where: { id },
        data: { copyFailure: failure, copyRefusedSince: since },
      });
      return false;
    }
    if (failure === "down") {
      await tx.ruleStakeholder.update({ where: { id }, data: before });
      return false;
    }
    await tx.ruleStakeholder.update({
      where: { id },
      data: {
        copyFailure: failure,
        // The server took the address before it got the message.
        ...(handedOver ? { copyRefusedSince: null } : {}),
        ...(failure === "unanswered"
          ? {
              copyTryAt: afterHours(
                24 *
                  Math.min(
                    MAX_UNANSWERED_WAIT_DAYS,
                    2 ** Math.min(before.copyTries, 10),
                  ),
              ),
            }
          : {}),
      },
    });
    return false;
  });
  return gaveUp ?? false;
}

/** 30 days from now, as the mail promises. */
export const newLinkEnd = () => new Date(Date.now() + DELETED_RULE_COPY_TTL_MS);
