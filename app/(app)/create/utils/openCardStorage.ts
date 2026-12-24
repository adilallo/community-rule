import type { MethodCardWorkingCopy } from "../../../../lib/create/methodCardWorkingCopy";

/** The words of the card that is open now, until they are saved or left. */
const OPEN_CARD_KEY = "create-flow-open-card";

export type StoredOpenCard = {
  /** The deck it was opened on, or "review". */
  place: string;
  /** Set while a finished Rule is edited, so its words stay out of a new one. */
  ruleId?: string;
  opened: MethodCardWorkingCopy;
  copy: MethodCardWorkingCopy;
};

/** Returns whether the browser kept it. */
export function writeOpenCard(card: StoredOpenCard): boolean {
  try {
    window.sessionStorage.setItem(OPEN_CARD_KEY, JSON.stringify(card));
    return true;
  } catch {
    return false;
  }
}

export function clearOpenCard(): void {
  try {
    window.sessionStorage.removeItem(OPEN_CARD_KEY);
  } catch {
    // Nothing was kept, so there is nothing to clear.
  }
}

function isWorkingCopy(value: unknown): value is MethodCardWorkingCopy {
  if (typeof value !== "object" || value === null) return false;
  const copy = value as Partial<MethodCardWorkingCopy>;
  return (
    typeof copy.group === "string" &&
    typeof copy.cardId === "string" &&
    typeof copy.name === "string" &&
    typeof copy.summary === "string" &&
    typeof copy.details === "object" &&
    copy.details !== null &&
    Array.isArray(copy.addedParts) &&
    Array.isArray(copy.visitedPartIds)
  );
}

export function readOpenCard(
  place: string,
  ruleId: string | undefined,
): StoredOpenCard | null {
  try {
    const card = JSON.parse(
      window.sessionStorage.getItem(OPEN_CARD_KEY) ?? "null",
    ) as Partial<StoredOpenCard> | null;
    return card?.place === place &&
      card.ruleId === ruleId &&
      isWorkingCopy(card.opened) &&
      isWorkingCopy(card.copy)
      ? (card as StoredOpenCard)
      : null;
  } catch {
    return null;
  }
}
