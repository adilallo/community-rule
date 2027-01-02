import { cookies } from "next/headers";
import { prisma } from "./db";
import { getSessionPepper } from "./env";
import { hashRuleClaimToken } from "./hash";

const GUEST_RULE_CLAIM_COOKIE_NAME = "cr_rule_claim";

const CLAIM_COOKIE_MAX_AGE_SEC = 60 * 60 * 24 * 30;
export const GUEST_RULE_CLAIM_MAX_AGE_MS = CLAIM_COOKIE_MAX_AGE_SEC * 1000;
const CLAIM_COOKIE_MAX_TOKENS = 8;
/** The Rules of a login link and the Rules of this browser. */
export const PENDING_GUEST_RULES_MAX = CLAIM_COOKIE_MAX_TOKENS * 2;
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
  return hashes.slice(-PENDING_GUEST_RULES_MAX);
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

/** Hashes of the guest Rules held in this browser. Throws when it cannot tell. */
export async function readGuestClaimHashesFromCookie(): Promise<string[]> {
  const store = await cookies();
  const tokens = parseClaimTokens(
    store.get(GUEST_RULE_CLAIM_COOKIE_NAME)?.value,
  );
  if (tokens.length === 0) return [];
  const pepper = getSessionPepper();
  return [...new Set(tokens.map((token) => hashRuleClaimToken(token, pepper)))];
}

/** As {@link readGuestClaimHashesFromCookie}, but empty when it cannot tell. */
export async function snapshotGuestClaimHashesFromCookie(): Promise<string[]> {
  try {
    return await readGuestClaimHashesFromCookie();
  } catch {
    return [];
  }
}

export type PendingGuestRule = {
  id: string;
  title: string;
};

/** The Rules without an account among the claim hashes. */
export async function findGuestRules(
  hashes: string[],
): Promise<(PendingGuestRule & { claimTokenHash: string | null })[]> {
  const claimHashes = parseClaimHashList(hashes);
  if (claimHashes.length === 0) return [];
  return prisma.publishedRule.findMany({
    where: { claimTokenHash: { in: claimHashes }, userId: null },
    select: { id: true, title: true, claimTokenHash: true },
    orderBy: { createdAt: "asc" },
  });
}

export async function listGuestRulesByClaimHashes(
  hashes: string[],
): Promise<PendingGuestRule[]> {
  return (await findGuestRules(hashes)).map(({ id, title }) => ({ id, title }));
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

/**
 * Adds the Rules in `ruleIds` to an account. Only those that have no account
 * and are among the claim hashes.
 */
export async function claimGuestRules(
  userId: string,
  hashes: string[],
  ruleIds: string[],
): Promise<number> {
  const { count } = await prisma.publishedRule.updateMany({
    where: {
      id: { in: ruleIds },
      claimTokenHash: { in: parseClaimHashList(hashes) },
      userId: null,
    },
    data: { userId, claimTokenHash: null },
  });
  return count;
}
