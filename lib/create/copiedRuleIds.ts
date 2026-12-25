const COPIED_RULE_IDS_KEY = "profile.copiedRuleIds";
/** Profile only asks about Rules from the last day. */
const MAX_COPIED_RULE_IDS = 20;

export function readCopiedRuleIds(): string[] {
  try {
    const stored: unknown = JSON.parse(
      window.localStorage.getItem(COPIED_RULE_IDS_KEY) ?? "[]",
    );
    return Array.isArray(stored)
      ? stored.filter((id): id is string => typeof id === "string")
      : [];
  } catch {
    return [];
  }
}

/** Without this, Profile greets a copy as a Rule the person just finished. */
export function noteCopiedRuleId(id: string): void {
  try {
    window.localStorage.setItem(
      COPIED_RULE_IDS_KEY,
      JSON.stringify(
        [id, ...readCopiedRuleIds()].slice(0, MAX_COPIED_RULE_IDS),
      ),
    );
  } catch {
    // Storage is off: the next Profile visit calls the copy finished.
  }
}

export function clearCopiedRuleIds(): void {
  try {
    window.localStorage.removeItem(COPIED_RULE_IDS_KEY);
  } catch {
    // Storage is off, so nothing was kept.
  }
}
