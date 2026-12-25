import type { GuestRuleShareSettings } from "../ruleShareTypes";
import { RULE_VISIBILITY, type RuleVisibility } from "../ruleVisibility";
import { prisma } from "./db";
import {
  GUEST_RULE_CLAIM_MAX_AGE_MS,
  browserHoldsClaimForHash,
} from "./guestRuleClaim";
import { rateLimitHits } from "./rateLimit";
import { toShareLinkSettings } from "./ruleShare";
import { allocateShareSlug } from "./shareSlug";

const DAY_MS = 24 * 60 * 60 * 1000;
export const GUEST_LINKS_PER_IP_PER_DAY = 60;

/**
 * The Rule, only while nobody owns it and this browser finished it. Null says
 * nothing about whether the Rule exists, so answer every null the same way.
 */
async function guestRule(ruleId: string) {
  const row = await prisma.publishedRule.findUnique({
    where: { id: ruleId },
    select: {
      id: true,
      userId: true,
      claimTokenHash: true,
      visibility: true,
      shareSlug: true,
      title: true,
      createdAt: true,
      updatedAt: true,
    },
  });
  if (!row || row.userId != null) return null;
  return (await browserHoldsClaimForHash(row.claimTokenHash)) ? row : null;
}

/** Run before reading a request body, whose errors would confirm the Rule exists. */
export async function browserHoldsGuestRule(ruleId: string): Promise<boolean> {
  return (await guestRule(ruleId)) != null;
}

export async function getGuestRuleShareSettings(opts: {
  ruleId: string;
  origin: string;
}): Promise<GuestRuleShareSettings | null> {
  const row = await guestRule(opts.ruleId);
  if (!row) return null;
  return {
    ...toShareLinkSettings({
      visibility: row.visibility,
      shareSlug: row.shareSlug,
      title: row.title,
      origin: opts.origin,
      ruleId: row.id,
    }),
    // The cleanup keeps featured Rules, so their links have no last day.
    stopsAt:
      row.visibility === RULE_VISIBILITY.public_and_featured
        ? null
        : new Date(
            row.createdAt.getTime() + GUEST_RULE_CLAIM_MAX_AGE_MS,
          ).toISOString(),
  };
}

type GuestShareResult =
  | { ok: true; settings: GuestRuleShareSettings }
  | { ok: false; reason: "unauthorized" | "forbidden" | "community_agreed" }
  | { ok: false; reason: "rate_limited"; retryAfterMs: number };

export async function patchGuestRuleShare(opts: {
  ruleId: string;
  origin: string;
  clientIp: string;
  visibility: RuleVisibility;
  communityAgreed?: boolean;
}): Promise<GuestShareResult> {
  const row = await guestRule(opts.ruleId);
  if (!row) return { ok: false, reason: "unauthorized" };
  if (opts.visibility === RULE_VISIBILITY.public_and_featured) {
    return { ok: false, reason: "forbidden" };
  }

  const turnOn = opts.visibility === RULE_VISIBILITY.shared_by_link;
  if (turnOn && row.visibility === RULE_VISIBILITY.private) {
    if (opts.communityAgreed !== true) {
      return { ok: false, reason: "community_agreed" };
    }
    const limit = rateLimitHits(
      `guest-share-ip:${opts.clientIp}`,
      GUEST_LINKS_PER_IP_PER_DAY,
      DAY_MS,
    );
    if (limit.ok === false) {
      return {
        ok: false,
        reason: "rate_limited",
        retryAfterMs: limit.retryAfterMs,
      };
    }
  }

  if (opts.visibility !== row.visibility) {
    // A login or a second press can land after the read above. Neither may be
    // overwritten: the account owns the link from then on, and the first press
    // already gave its address out.
    await prisma.publishedRule.updateMany({
      where: {
        id: row.id,
        userId: null,
        claimTokenHash: row.claimTokenHash,
        visibility: row.visibility,
      },
      data: turnOn
        ? {
            visibility: RULE_VISIBILITY.shared_by_link,
            shareSlug: row.shareSlug ?? (await allocateShareSlug()),
            updatedAt: row.updatedAt,
          }
        : {
            visibility: RULE_VISIBILITY.private,
            shareSlug: null,
            exportTokenVersion: { increment: 1 },
            updatedAt: row.updatedAt,
          },
    });
  }

  const settings = await getGuestRuleShareSettings(opts);
  return settings
    ? { ok: true, settings }
    : { ok: false, reason: "unauthorized" };
}
