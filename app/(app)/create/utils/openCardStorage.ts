import type { MethodCardWorkingCopy } from "../../../../lib/create/methodCardWorkingCopy";
import type { MethodFacetGroupKey } from "../../../../lib/create/removeMethodCardFromFacetSelection";

/** The words of the card that is open now, until they are saved or left. */
const OPEN_CARD_KEY = "create-flow-open-card";

/** Words a person closed a card on and chose to keep. They live as long as the draft, in this browser only. */
const KEPT_CARDS_KEY = "create-flow-kept-cards";

type KeptCard = { ruleId?: string; copy: MethodCardWorkingCopy };

/** Set while the browser stores nothing, so Keep still holds on this page. */
let keptInMemory: KeptCard[] | null = null;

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

function readKeptCards(): KeptCard[] {
  if (keptInMemory) return keptInMemory;
  try {
    const cards: unknown = JSON.parse(
      window.localStorage.getItem(KEPT_CARDS_KEY) ?? "[]",
    );
    return Array.isArray(cards)
      ? cards.filter((card) => isWorkingCopy(card?.copy))
      : [];
  } catch {
    return [];
  }
}

function writeKeptCards(cards: KeptCard[]): void {
  try {
    if (cards.length > 0) {
      window.localStorage.setItem(KEPT_CARDS_KEY, JSON.stringify(cards));
    } else {
      window.localStorage.removeItem(KEPT_CARDS_KEY);
    }
    keptInMemory = null;
  } catch {
    keptInMemory = cards;
  }
}

/** The kept cards of one part of this Rule, the last one kept first. */
export function readKeptCopies(
  ruleId: string | undefined,
  group: MethodFacetGroupKey,
): MethodCardWorkingCopy[] {
  return readKeptCards()
    .filter((card) => card.ruleId === ruleId && card.copy.group === group)
    .map((card) => card.copy)
    .reverse();
}

export function forgetKeptCopy(
  ruleId: string | undefined,
  { group, cardId }: Pick<MethodCardWorkingCopy, "group" | "cardId">,
): void {
  const cards = readKeptCards();
  const others = cards.filter(
    (card) =>
      card.ruleId !== ruleId ||
      card.copy.group !== group ||
      card.copy.cardId !== cardId,
  );
  if (others.length < cards.length) writeKeptCards(others);
}

export function keepCopy(
  ruleId: string | undefined,
  copy: MethodCardWorkingCopy,
): void {
  forgetKeptCopy(ruleId, copy);
  writeKeptCards([...readKeptCards(), { ruleId, copy }]);
}

/** All words on cards that are in this browser only, or "" when there are none. */
export function readCardWords(): string {
  const kept = readKeptCards();
  let open: string | null = null;
  try {
    open = window.sessionStorage.getItem(OPEN_CARD_KEY);
  } catch {
    // Nothing was kept, so there is nothing to lose.
  }
  return kept.length > 0 || open !== null ? JSON.stringify([kept, open]) : "";
}

/** For when the draft these words belong to is gone. */
export function clearCardWords(): void {
  clearOpenCard();
  writeKeptCards([]);
}
