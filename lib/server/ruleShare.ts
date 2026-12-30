import {
  RULE_VISIBILITY,
  canReadPublishedRule,
  type RuleVisibility,
} from "../ruleVisibility";
import {
  emailInitials,
  type RuleShareSettings,
  type SharePerson,
} from "../ruleShareTypes";
import { formatShareUrlDisplay, shareCopyUrl } from "../sharePaths";
import { prisma } from "./db";
import {
  RULE_READER_SELECT,
  hasAdminRights,
  logPrivilegedRuleRead,
  ruleReadAccess,
  writeUnlessDeleted,
  type RuleReaderRow,
} from "./ruleAccess";
import { inviteStatus } from "./inviteSending";
import type { SessionUser } from "./session";
import { allocateShareSlug } from "./shareSlug";

type ShareRefusal = "not_found" | "forbidden";

/** Only the owner and named admins pass, so a non-owner here used admin rights. */
async function shareRefusal(
  row: RuleReaderRow,
  user: SessionUser,
): Promise<ShareRefusal | null> {
  if (row.userId === user.id || hasAdminRights(row, user)) return null;
  return canReadPublishedRule(await ruleReadAccess(row, user))
    ? "forbidden"
    : "not_found";
}

/** Run before reading a request body, whose errors would confirm the Rule exists. */
export async function getRuleShareRefusal(opts: {
  ruleId: string;
  user: SessionUser;
}): Promise<ShareRefusal | null> {
  const row = await prisma.publishedRule.findUnique({
    where: { id: opts.ruleId },
    select: RULE_READER_SELECT,
  });
  return row ? shareRefusal(row, opts.user) : "not_found";
}

type ShareLinkOpts = {
  visibility: RuleVisibility;
  shareSlug: string | null;
  title: string;
  origin: string;
  ruleId: string;
};

export function toShareLinkSettings(
  opts: ShareLinkOpts,
): Omit<RuleShareSettings, "ownerEmail" | "ownerInitials" | "readers"> {
  const shareUrl = shareCopyUrl({
    origin: opts.origin,
    ruleId: opts.ruleId,
    shareSlug: opts.shareSlug,
    visibility: opts.visibility,
  });
  const shareUrlDisplay =
    opts.shareSlug &&
    (opts.visibility === RULE_VISIBILITY.shared_by_link ||
      opts.visibility === RULE_VISIBILITY.public_and_featured)
      ? formatShareUrlDisplay(opts.origin, opts.shareSlug)
      : null;
  return {
    visibility: opts.visibility,
    shareSlug: opts.shareSlug,
    shareUrl,
    shareUrlDisplay,
    title: opts.title,
    copyEnabled: true,
  };
}

function toShareSettings(
  opts: ShareLinkOpts & { ownerEmail: string; readers: SharePerson[] },
): RuleShareSettings {
  return {
    ...toShareLinkSettings(opts),
    ownerEmail: opts.ownerEmail,
    ownerInitials: emailInitials(opts.ownerEmail),
    readers: opts.readers,
  };
}

export async function getOwnedRuleShareSettings(opts: {
  ruleId: string;
  user: SessionUser;
  origin: string;
  requestPath: string;
}): Promise<RuleShareSettings | ShareRefusal> {
  const row = await prisma.publishedRule.findUnique({
    where: { id: opts.ruleId },
    select: {
      ...RULE_READER_SELECT,
      title: true,
      shareSlug: true,
      user: { select: { email: true } },
      stakeholders: {
        select: {
          id: true,
          email: true,
          userId: true,
          acceptedAt: true,
          sendingAt: true,
        },
        orderBy: [{ invitedAt: "asc" }, { id: "asc" }],
      },
    },
  });
  if (!row) return "not_found";
  const refusal = await shareRefusal(row, opts.user);
  if (refusal) return refusal;
  await logPrivilegedRuleRead(
    row.id,
    await ruleReadAccess(row, opts.user),
    opts.requestPath,
    true,
  );
  const ownerEmail = (
    row.user?.email ?? opts.user.email
  )
    .trim()
    .toLowerCase();
  const ownerId = row.userId ?? opts.user.id;
  const readers: SharePerson[] = row.stakeholders
    .map((s) => ({
      id: s.id,
      email: s.email.trim().toLowerCase(),
      userId: s.userId,
      status: inviteStatus(s),
    }))
    // Only the owner's own row stays out. Any other one takes up its address,
    // so the owner has to see it to take it off.
    .filter(
      (s) =>
        s.email.length > 0 &&
        (s.email !== ownerEmail || (s.userId !== null && s.userId !== ownerId)),
    )
    .map((s) => ({
      id: s.id,
      email: s.email,
      initials: emailInitials(s.email),
      role: "reader" as const,
      ...(s.status === "sending" || s.status === "unsent"
        ? { invite: s.status }
        : {}),
    }));
  return toShareSettings({
    visibility: row.visibility,
    shareSlug: row.shareSlug,
    title: row.title,
    origin: opts.origin,
    ruleId: row.id,
    ownerEmail,
    readers,
  });
}

export async function patchOwnedRuleShare(opts: {
  ruleId: string;
  user: SessionUser;
  origin: string;
  requestPath: string;
  visibility: RuleVisibility;
  communityAgreed?: boolean;
}): Promise<
  | { ok: true; settings: RuleShareSettings }
  | { ok: false; reason: "not_found" | "forbidden" | "community_agreed" }
> {
  const row = await prisma.publishedRule.findUnique({
    where: { id: opts.ruleId },
    select: { ...RULE_READER_SELECT, shareSlug: true, updatedAt: true },
  });
  if (!row) return { ok: false, reason: "not_found" };

  const refusal = await shareRefusal(row, opts.user);
  if (refusal) return { ok: false, reason: refusal };
  const isOwner = row.userId === opts.user.id;
  const isAdmin = hasAdminRights(row, opts.user);

  if (
    opts.visibility === RULE_VISIBILITY.public_and_featured &&
    !isAdmin
  ) {
    return { ok: false, reason: "forbidden" };
  }

  if (
    opts.visibility === RULE_VISIBILITY.shared_by_link &&
    row.visibility !== RULE_VISIBILITY.shared_by_link &&
    row.visibility !== RULE_VISIBILITY.public_and_featured &&
    opts.communityAgreed !== true
  ) {
    return { ok: false, reason: "community_agreed" };
  }

  if (!isOwner && opts.visibility !== RULE_VISIBILITY.public_and_featured) {
    return { ok: false, reason: "forbidden" };
  }

  let shareSlug = row.shareSlug;
  if (opts.visibility === RULE_VISIBILITY.private) {
    shareSlug = null;
  } else if (
    opts.visibility === RULE_VISIBILITY.shared_by_link &&
    (row.visibility === RULE_VISIBILITY.private || shareSlug == null)
  ) {
    shareSlug = await allocateShareSlug();
  }

  const turningLinkOff =
    opts.visibility === RULE_VISIBILITY.private &&
    row.visibility !== RULE_VISIBILITY.private;

  const access = await ruleReadAccess(row, opts.user);
  const saved = await writeUnlessDeleted(() =>
    prisma.$transaction(async (tx) => {
      // Featuring makes the Rule public, so the settings read below no longer
      // counts as an admin reading a private Rule.
      await logPrivilegedRuleRead(row.id, access, opts.requestPath, true, tx);
      return tx.publishedRule.update({
        where: { id: row.id, deletingSince: null },
        data: {
          visibility: opts.visibility,
          shareSlug,
          // Readers see this date as "Last changed", and the Rule has not changed.
          updatedAt: row.updatedAt,
          ...(turningLinkOff
            ? { exportTokenVersion: { increment: 1 } }
            : {}),
        },
      });
    }),
  );
  if (saved === null) return { ok: false, reason: "not_found" };

  const settings = await getOwnedRuleShareSettings({
    ruleId: row.id,
    user: opts.user,
    origin: opts.origin,
    requestPath: opts.requestPath,
  });
  if (settings === "not_found" || settings === "forbidden") {
    return { ok: false, reason: settings };
  }
  return { ok: true, settings };
}
