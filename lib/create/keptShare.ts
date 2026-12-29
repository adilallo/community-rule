import { MAGIC_LINK_TTL_MS } from "../privacyRetention";

const KEPT_SHARE_KEY = "createFlow.keptShare";

/** What stood in Share when it asked for a login. */
export type KeptShare = {
  invite: string;
  question: "confirm" | "remove" | "turnOff" | null;
  communityAgreed: boolean;
  /** The email the Remove question is about. */
  removing: string | null;
};

type StoredShare = KeptShare & {
  ruleId: string;
  ownerEmail: string;
  keptAt: number;
};

function readKept(): Partial<StoredShare> | null {
  return JSON.parse(window.localStorage.getItem(KEPT_SHARE_KEY) ?? "null");
}

function isFor(kept: Partial<StoredShare>, email: string): boolean {
  return kept.ownerEmail?.toLowerCase() === email.toLowerCase();
}

/** 0 once it is too old. A time in the future counts as too old: the clock was set back. */
function msLeft({ keptAt }: Partial<StoredShare>): number {
  const age = typeof keptAt === "number" ? Date.now() - keptAt : -1;
  return age < 0 ? 0 : Math.max(0, MAGIC_LINK_TTL_MS - age);
}

let deletionTimer: number | undefined;

/**
 * In localStorage, because the login link opens a new tab. These are other
 * people's addresses: they must not go into the link or to the server.
 */
export function keepShare(
  ruleId: string,
  ownerEmail: string,
  share: KeptShare,
): void {
  try {
    const stored: StoredShare = {
      ...share,
      ruleId,
      ownerEmail,
      keptAt: Date.now(),
    };
    window.localStorage.setItem(KEPT_SHARE_KEY, JSON.stringify(stored));
    dropStaleKeptShare(null);
  } catch {
    // Storage is off: Share opens empty after the login.
  }
}

export function forgetKeptShare(): void {
  try {
    window.localStorage.removeItem(KEPT_SHARE_KEY);
  } catch {
    // Storage is off, so nothing was kept.
  }
}

/**
 * Called on every page, with the address logged in there once that is known.
 * What is still fresh goes at the end of its hour, but only while a page is
 * open: a closed browser can only delete it on the next visit.
 */
export function dropStaleKeptShare(email: string | null): void {
  try {
    const stored = readKept();
    if (!stored) return;
    const left = msLeft(stored);
    if (left === 0 || (email !== null && !isFor(stored, email))) {
      forgetKeptShare();
      return;
    }
    window.clearTimeout(deletionTimer);
    deletionTimer = window.setTimeout(() => dropStaleKeptShare(null), left);
  } catch {
    forgetKeptShare();
  }
}

/**
 * Gives it back once, to the same owner on the same Rule, for as long as a
 * login link works.
 */
export function takeKeptShare(
  ruleId: string,
  ownerEmail: string,
): KeptShare | null {
  try {
    const stored = readKept();
    forgetKeptShare();
    if (
      stored?.ruleId !== ruleId ||
      !isFor(stored, ownerEmail) ||
      msLeft(stored) === 0
    ) {
      return null;
    }
    return {
      invite: typeof stored.invite === "string" ? stored.invite : "",
      question: stored.question ?? null,
      communityAgreed: stored.communityAgreed === true,
      removing: typeof stored.removing === "string" ? stored.removing : null,
    };
  } catch {
    return null;
  }
}
