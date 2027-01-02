import type {
  MyPublishedRule,
  ServerDraftForProfile,
} from "../../../../lib/create/api";
import { lastAccountId } from "../../../../lib/create/draftAccount";

export type ProfileGreeting = "first" | "return" | "finished";

/** Kept through Log out, so the next login is still a return visit. */
const PROFILE_LAST_VISIT_KEY = "profile.lastVisit";
const DAY_MS = 24 * 60 * 60 * 1000;

export type ProfileVisit = {
  at: number;
  /** The account has held a Rule of its own, deleted or not. */
  hadRule: boolean;
};

export function readLastProfileVisit(userId: string): ProfileVisit | null {
  try {
    const raw = window.localStorage.getItem(PROFILE_LAST_VISIT_KEY);
    const stored = raw
      ? (JSON.parse(raw) as {
          userId?: unknown;
          at?: unknown;
          hadRule?: unknown;
        })
      : null;
    return stored?.userId === userId && typeof stored.at === "number"
      ? { at: stored.at, hadRule: stored.hadRule === true }
      : null;
  } catch {
    return null;
  }
}

/** What the browser remembers of `hadRule` before the account has answered. */
export function hadRuleAtLastVisit(): boolean {
  const userId = lastAccountId();
  return userId !== null && readLastProfileVisit(userId)?.hadRule === true;
}

export function writeLastProfileVisit(
  userId: string,
  { at, hadRule }: ProfileVisit,
): void {
  try {
    window.localStorage.setItem(
      PROFILE_LAST_VISIT_KEY,
      JSON.stringify({ userId, at, hadRule }),
    );
  } catch {
    // Storage is off: every visit is greeted by what the account holds.
  }
}

export function clearLastProfileVisit(): void {
  try {
    window.localStorage.removeItem(PROFILE_LAST_VISIT_KEY);
  } catch {
    // Storage is off, so nothing was kept.
  }
}

/**
 * A copy is a Rule the account has, but not one the person just finished.
 *
 * The day limit is for a browser with no visit on record: a Rule or draft from
 * before then means the person has been here on another device.
 */
export function profileGreeting({
  rules,
  copiedRuleIds,
  draft,
  lastVisit,
  now,
}: {
  rules: MyPublishedRule[];
  copiedRuleIds: string[];
  draft: ServerDraftForProfile;
  lastVisit: number | null;
  now: number;
}): ProfileGreeting {
  const owned = rules.filter((rule) => rule.role === "owner");
  const since = Math.max(lastVisit ?? 0, now - DAY_MS);
  if (
    owned.some(
      (rule) =>
        !copiedRuleIds.includes(rule.id) && Date.parse(rule.createdAt) > since,
    )
  ) {
    return "finished";
  }
  if (lastVisit !== null || owned.length > 0) return "return";
  return draft.hasDraft && Date.parse(draft.updatedAt) <= now - DAY_MS
    ? "return"
    : "first";
}
