import { invitedPeople } from "../create/parseInviteEmails";
import { MAX_STAKEHOLDER_EMAILS } from "../create/stakeholderLimits";
import { prisma } from "./db";
import {
  rateLimitHits,
  rateLimitHitsCheck,
  rateLimitHitsConsume,
} from "./rateLimit";
import { errorJson, type ApiErrorCode } from "./responses";

const DAY_MS = 24 * 60 * 60 * 1000;

export const MAX_RULE_READERS = MAX_STAKEHOLDER_EMAILS;
export const ACCOUNT_INVITES_PER_DAY = 300;
export const ACCOUNT_NEW_RULES_PER_DAY = 20;
export const WORKSHOP_SIGNUP_IP_PER_HOUR = 10;
export const WEB_VITALS_POSTS_PER_MINUTE = 30;
/** Room for a workshop of 40 people behind one address, searching as they type. */
export const PLACE_SEARCHES_IP_PER_HOUR = 2000;
/** Room for a workshop on one network. */
export const STARTED_RULES_IP_PER_HOUR = 40;
/** Holds down what someone with many networks could add to the total. */
export const STARTED_RULES_SITE_PER_HOUR = 200;
/** Room for a workshop on one network, with every page and step a visit. */
export const VISITS_IP_PER_HOUR = 1_000;
export const VISITS_SITE_PER_HOUR = 20_000;
/** Beyond this, one network's outside sites count as "other". */
export const OUTSIDE_SITES_IP_PER_HOUR = 30;
export const GUEST_UPLOAD_DAILY_COUNT = 20;
export const GUEST_UPLOAD_DAILY_BYTES = 25 * 1024 * 1024;
/** For the files of one account that are not on a finished Rule. */
export const ACCOUNT_UPLOAD_BYTES = 100 * 1024 * 1024;
export const WORKSHOP_UNLOCK_MAX_FAILURES = 5;
export const WORKSHOP_UNLOCK_WINDOW_MS = 15 * 60 * 1000;

export const RULE_READER_CAP_MESSAGE =
  "You can invite up to 300 people to a Rule. Ask an organizer if your community needs more.";
export const ACCOUNT_INVITE_CAP_MESSAGE =
  "You can send up to 300 invitations a day. Ask an organizer if your community needs more.";
export const ACCOUNT_RULE_CAP_MESSAGE =
  "You can start up to 20 Rules a day. Ask an organizer if your community needs more.";
export const WORKSHOP_SIGNUP_CAP_MESSAGE =
  "Too many workshop signups from this network. Ask an organizer if you need help.";
export const GUEST_UPLOAD_CAP_MESSAGE =
  "You can upload only so many files a day while logged out. Ask an organizer if your community needs more.";
export const ACCOUNT_UPLOAD_CAP_MESSAGE =
  "This file would put you over the 100 MB limit. A smaller file may fit. Files removed from a saved draft can still count for 30 days after its last save.";

export function capReached(
  message: string,
  status = 429,
  code: ApiErrorCode = "rate_limited",
) {
  return errorJson(code, message, status);
}

export function overReaderCap(
  emails: string[] | undefined,
  ownerEmail?: string,
): boolean {
  return invitedPeople(emails, ownerEmail).length > MAX_RULE_READERS;
}

export function readerCapReached() {
  return errorJson("validation_error", RULE_READER_CAP_MESSAGE, 400);
}

export async function accountNewRuleCount(userId: string): Promise<number> {
  const since = new Date(Date.now() - DAY_MS);
  return prisma.publishedRule.count({
    where: { userId, createdAt: { gte: since } },
  });
}

export async function accountInviteCountToday(userId: string): Promise<number> {
  const since = new Date(Date.now() - DAY_MS);
  return prisma.ruleStakeholder.count({
    where: { invitedByUserId: userId, invitedAt: { gte: since } },
  });
}

export async function accountReachedNewRuleCap(userId: string): Promise<boolean> {
  return (await accountNewRuleCount(userId)) >= ACCOUNT_NEW_RULES_PER_DAY;
}

/** Looks without spending. The rows alone forget Rules deleted today. */
export async function accountMayStartRule(userId: string): Promise<boolean> {
  if (await accountReachedNewRuleCap(userId)) return false;
  return rateLimitHitsCheck(
    `account-rules:${userId}`,
    ACCOUNT_NEW_RULES_PER_DAY,
    DAY_MS,
  ).ok;
}

export async function consumeAccountNewRule(userId: string): Promise<boolean> {
  if (await accountReachedNewRuleCap(userId)) return false;
  const hit = rateLimitHits(
    `account-rules:${userId}`,
    ACCOUNT_NEW_RULES_PER_DAY,
    DAY_MS,
  );
  return hit.ok;
}

export async function consumeAccountInvites(
  userId: string,
  count: number,
): Promise<boolean> {
  if (count <= 0) return true;
  const stored = await accountInviteCountToday(userId);
  if (stored + count > ACCOUNT_INVITES_PER_DAY) return false;
  const hit = rateLimitHitsConsume(
    `account-invites:${userId}`,
    count,
    ACCOUNT_INVITES_PER_DAY,
    DAY_MS,
  );
  return hit.ok;
}
