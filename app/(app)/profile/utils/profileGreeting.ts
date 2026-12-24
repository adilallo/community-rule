import type {
  MyPublishedRule,
  ServerDraftForProfile,
} from "../../../../lib/create/api";

export type ProfileGreeting = "first" | "return" | "finished";

/** Kept through Log out, so the next login is still a return visit. */
const PROFILE_LAST_VISIT_KEY = "profile.lastVisit";
const DAY_MS = 24 * 60 * 60 * 1000;

export function readLastProfileVisit(userId: string): number | null {
  try {
    const raw = window.localStorage.getItem(PROFILE_LAST_VISIT_KEY);
    const stored = raw ? (JSON.parse(raw) as { userId?: unknown; at?: unknown }) : null;
    return stored?.userId === userId && typeof stored.at === "number"
      ? stored.at
      : null;
  } catch {
    return null;
  }
}

export function writeLastProfileVisit(userId: string, at: number): void {
  try {
    window.localStorage.setItem(
      PROFILE_LAST_VISIT_KEY,
      JSON.stringify({ userId, at }),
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
 * The day limit is for a browser with no visit on record: a Rule or draft from
 * before then means the person has been here on another device.
 */
export function profileGreeting({
  rules,
  draft,
  lastVisit,
  now,
}: {
  rules: MyPublishedRule[];
  draft: ServerDraftForProfile;
  lastVisit: number | null;
  now: number;
}): ProfileGreeting {
  const finished = rules
    .filter((rule) => rule.role === "owner")
    .map((rule) => Date.parse(rule.createdAt));
  const since = Math.max(lastVisit ?? 0, now - DAY_MS);
  if (finished.some((at) => at > since)) return "finished";
  if (lastVisit !== null || finished.length > 0) return "return";
  return draft.hasDraft && Date.parse(draft.updatedAt) <= now - DAY_MS
    ? "return"
    : "first";
}
