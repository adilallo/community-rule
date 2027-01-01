import { cookies } from "next/headers";
import { logger } from "../logger";
import { prisma } from "./db";
import { getSessionPepper } from "./env";
import { hashRuleClaimToken } from "./hash";

const GUEST_RULE_CLAIM_COOKIE_NAME = "cr_rule_claim";

const CLAIM_COOKIE_MAX_AGE_SEC = 60 * 60 * 24 * 30;
export const GUEST_RULE_CLAIM_MAX_AGE_MS = CLAIM_COOKIE_MAX_AGE_SEC * 1000;
const CLAIM_COOKIE_MAX_TOKENS = 8;
const TOKEN_MIN_LEN = 16;
const TOKEN_MAX_LEN = 128;
const HASH_MIN_LEN = 16;
const HASH_MAX_LEN = 128;

function cookieOptions(): {
  httpOnly: true;
  secure: boolean;
  sameSite: "lax";
  path: "/";
  maxAge: number;
} {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: CLAIM_COOKIE_MAX_AGE_SEC,
  };
}

function parseClaimTokens(raw: string | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const tokens: string[] = [];
    for (const item of parsed) {
      if (typeof item !== "string") continue;
      if (item.length < TOKEN_MIN_LEN || item.length > TOKEN_MAX_LEN) continue;
      tokens.push(item);
    }
    return tokens.slice(-CLAIM_COOKIE_MAX_TOKENS);
  } catch {
    return [];
  }
}

export function parseClaimHashList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const hashes: string[] = [];
  for (const item of value) {
    if (typeof item !== "string") continue;
    if (item.length < HASH_MIN_LEN || item.length > HASH_MAX_LEN) continue;
    if (!hashes.includes(item)) hashes.push(item);
  }
  return hashes.slice(-CLAIM_COOKIE_MAX_TOKENS);
}

/** Remember a guest-publish claim secret on this browser (httpOnly). */
export async function issueGuestRuleClaimCookie(token: string): Promise<void> {
  const store = await cookies();
  const existing = parseClaimTokens(
    store.get(GUEST_RULE_CLAIM_COOKIE_NAME)?.value,
  );
  const next = [
    ...existing.filter((item) => item !== token),
    token,
  ].slice(-CLAIM_COOKIE_MAX_TOKENS);
  store.set(
    GUEST_RULE_CLAIM_COOKIE_NAME,
    JSON.stringify(next),
    cookieOptions(),
  );
}

export async function clearGuestRuleClaimCookie(): Promise<void> {
  const store = await cookies();
  store.set(GUEST_RULE_CLAIM_COOKIE_NAME, "", {
    ...cookieOptions(),
    maxAge: 0,
  });
}

/** True when this browser's claim cookie hashes to `claimTokenHash`. */
export async function browserHoldsClaimForHash(
  claimTokenHash: string | null | undefined,
): Promise<boolean> {
  if (typeof claimTokenHash !== "string" || claimTokenHash.length === 0) {
    return false;
  }
  try {
    const store = await cookies();
    const tokens = parseClaimTokens(
      store.get(GUEST_RULE_CLAIM_COOKIE_NAME)?.value,
    );
    if (tokens.length === 0) return false;
    let pepper: string;
    try {
      pepper = getSessionPepper();
    } catch {
      return false;
    }
    return tokens.some(
      (token) => hashRuleClaimToken(token, pepper) === claimTokenHash,
    );
  } catch {
    return false;
  }
}

/**
 * Hashes of guest Rules held in this browser, to store on a login request.
 * Empty when the cookie is missing or unreadable.
 */
export async function snapshotGuestClaimHashesFromCookie(): Promise<string[]> {
  try {
    const store = await cookies();
    const tokens = parseClaimTokens(
      store.get(GUEST_RULE_CLAIM_COOKIE_NAME)?.value,
    );
    if (tokens.length === 0) return [];
    let pepper: string;
    try {
      pepper = getSessionPepper();
    } catch {
      return [];
    }
    const hashes: string[] = [];
    for (const token of tokens) {
      const hash = hashRuleClaimToken(token, pepper);
      if (!hashes.includes(hash)) hashes.push(hash);
    }
    return hashes.slice(-CLAIM_COOKIE_MAX_TOKENS);
  } catch {
    return [];
  }
}

export type PendingGuestRule = {
  id: string;
  title: string;
};

export async function listGuestRulesByClaimHashes(
  hashes: string[],
): Promise<PendingGuestRule[]> {
  const claimHashes = parseClaimHashList(hashes);
  if (claimHashes.length === 0) return [];
  const rows = await prisma.publishedRule.findMany({
    where: { claimTokenHash: { in: claimHashes }, userId: null },
    select: { id: true, title: true },
    orderBy: { createdAt: "asc" },
  });
  return rows;
}

/**
 * The Rule finished last among the given claim hashes. Checks the 30 days
 * itself, because cleanup runs only once a day.
 */
export async function findNewestGuestRule(
  hashes: string[],
): Promise<PendingGuestRule | null> {
  const claimHashes = parseClaimHashList(hashes);
  if (claimHashes.length === 0) return null;
  return prisma.publishedRule.findFirst({
    where: {
      claimTokenHash: { in: claimHashes },
      userId: null,
      deletingSince: null,
      createdAt: { gt: new Date(Date.now() - GUEST_RULE_CLAIM_MAX_AGE_MS) },
    },
    select: { id: true, title: true },
    orderBy: { createdAt: "desc" },
  });
}

/** Attach ownerless published rules for the given claim hashes. */
export async function claimGuestRulesByHashes(
  userId: string,
  hashes: string[],
): Promise<number> {
  if (typeof userId !== "string" || userId.trim() === "") return 0;
  const claimHashes = parseClaimHashList(hashes);
  if (claimHashes.length === 0) return 0;

  let claimed = 0;
  for (const claimTokenHash of claimHashes) {
    const result = await prisma.publishedRule.updateMany({
      where: { claimTokenHash, userId: null },
      data: { userId, claimTokenHash: null },
    });
    claimed += result.count;
  }
  return claimed;
}

/**
 * Attach ownerless published rules whose claim secrets are in this browser's
 * cookie to `userId`, then drop the cookie. Never throws to the caller.
 * Prefer {@link claimGuestRulesByHashes} for login-link claims.
 */
export async function claimGuestRulesForUser(userId: string): Promise<number> {
  if (typeof userId !== "string" || userId.trim() === "") return 0;

  try {
    const hashes = await snapshotGuestClaimHashesFromCookie();
    if (hashes.length === 0) return 0;
    const claimed = await claimGuestRulesByHashes(userId, hashes);
    await clearGuestRuleClaimCookie();
    return claimed;
  } catch (err) {
    logger.warn("[guest-rule-claim] failed", err);
    return 0;
  }
}
