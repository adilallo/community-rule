import type { CoreValueWords } from "../../../../lib/create/coreValueChipFacet";
import type { CustomMethodCardFieldBlock } from "../../../../lib/create/customMethodCardFieldBlocks";
import {
  draftCopyNow,
  draftSession,
  draftStorage,
  OPEN_CARD_KEY,
  withDraftCopy,
  type DraftCopy,
} from "../../../../lib/create/draftAccount";
import type { MethodCardWorkingCopy } from "../../../../lib/create/methodCardWorkingCopy";
import type { MethodFacetGroupKey } from "../../../../lib/create/removeMethodCardFromFacetSelection";
import type { CoreValueDetailEntry } from "../types";

/** Words a person closed a card on and chose to keep. They live as long as the draft, in this browser only. */
const KEPT_CARDS_KEY = "create-flow-kept-cards";

/** The same for a value the Rule holds. */
const KEPT_VALUES_KEY = "create-flow-kept-values";

type Kept = {
  /** Set while a finished Rule is edited, so its words stay out of a new one. */
  ruleId?: string;
  /**
   * The account whose saved draft these words belong to. They show nowhere
   * until that draft is loaded: the next person on this browser may be another.
   */
  savedFor?: string;
};

type KeptCard = Kept & { copy: MethodCardWorkingCopy };

export type KeptValueWords = {
  /** Missing on words kept before a name could be kept too. */
  label?: string;
  details: CoreValueDetailEntry;
  blocks: CustomMethodCardFieldBlock[] | null;
};

type KeptValue = Kept & { id: string; words: KeptValueWords };

/** Filled while the browser stores nothing, so Keep still holds on this page. */
const keptInMemory = new Map<DraftCopy, KeptCard[]>();
const keptValuesInMemory = new Map<DraftCopy, KeptValue[]>();

export type StoredOpenCard = {
  /** The deck it was opened on, or "review". */
  place: string;
  /** Set while a finished Rule is edited, so its words stay out of a new one. */
  ruleId?: string;
  opened: MethodCardWorkingCopy;
  copy: MethodCardWorkingCopy;
};

/** A value takes the same place as a card: only one of them is open at a time. */
export type StoredOpenValue = Pick<StoredOpenCard, "place" | "ruleId"> & {
  value: {
    id: string;
    opened: CoreValueWords;
    words: CoreValueWords;
    /** What is typed in Customize, until it is saved or kept there. */
    customized: CoreValueWords | null;
  };
};

type StoredOpen = Partial<StoredOpenCard> & Partial<StoredOpenValue>;

/** Names the card or value a dialog holds, without its words. */
type OpenEntry = Pick<StoredOpenCard, "place" | "ruleId"> & {
  copy?: Pick<MethodCardWorkingCopy, "group" | "cardId">;
  value?: Pick<StoredOpenValue["value"], "id">;
};

function holdsSameWords(open: StoredOpen, entry: OpenEntry): boolean {
  return (
    open.ruleId === entry.ruleId &&
    open.copy?.group === entry.copy?.group &&
    open.copy?.cardId === entry.copy?.cardId &&
    open.value?.id === entry.value?.id
  );
}

function isSavedFor(kept: Kept, userId?: string): boolean {
  return (
    kept.ruleId === undefined &&
    typeof kept.savedFor === "string" &&
    kept.savedFor !== "" &&
    (userId === undefined || kept.savedFor === userId)
  );
}

/** Without a Rule ID: the words of the draft in this browser. */
function isOf(kept: Kept, ruleId: string | undefined): boolean {
  return kept.ruleId === ruleId && !isSavedFor(kept);
}

/** Returns whether the browser kept it. */
export function writeOpenCard(card: StoredOpenCard | StoredOpenValue): boolean {
  const other = readStoredCard();
  // There is one place for an open card, and it can hold the only copy of the
  // words of another draft, or of another step opened by its address.
  if (other && !(holdsSameWords(other, card) && other.place === card.place)) {
    keepOpenCard(other);
  }
  try {
    draftSession.setItem(OPEN_CARD_KEY, JSON.stringify(card));
    return true;
  } catch {
    return false;
  }
}

function clearOpenCard(): void {
  try {
    draftSession.removeItem(OPEN_CARD_KEY);
  } catch {
    // Nothing was kept, so there is nothing to clear.
  }
}

/** Leaves the words of any other card, value, screen or Rule where they are. */
export function clearOpenCardOf(entry: OpenEntry): void {
  const open = readStoredCard();
  if (open && holdsSameWords(open, entry) && open.place === entry.place) {
    clearOpenCard();
  }
}

/**
 * Call before the kept words are read for a card or value that opens. Words
 * that still wait to open again, on this screen or on another for the same
 * card, would be missing here and then be dropped, or open over the next step.
 */
export function keepWaitingCardFor(entry: OpenEntry): void {
  const open = readStoredCard();
  if (
    open &&
    open.ruleId === entry.ruleId &&
    (open.place === entry.place || holdsSameWords(open, entry))
  ) {
    keepOpenCard(open);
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

function readStoredCard(): StoredOpen | null {
  try {
    const card: unknown = JSON.parse(
      draftSession.getItem(OPEN_CARD_KEY) ?? "null",
    );
    return typeof card === "object" ? card : null;
  } catch {
    return null;
  }
}

/** Moves the words of the open card or value to the kept ones of the same draft. */
function keepOpenCard({ ruleId, copy, value }: StoredOpen): void {
  if (isWorkingCopy(copy)) keepCopy(ruleId, copy);
  if (isOpenValue(value)) {
    keepValue(ruleId, value.id, value.customized ?? value.words);
  }
  clearOpenCard();
}

export function readOpenCard(
  place: string,
  ruleId: string | undefined,
): StoredOpenCard | null {
  const card = readStoredCard();
  return card?.place === place &&
    card.ruleId === ruleId &&
    isWorkingCopy(card.opened) &&
    isWorkingCopy(card.copy)
    ? (card as StoredOpenCard)
    : null;
}

function isOpenValue(value: unknown): value is StoredOpenValue["value"] {
  if (typeof value !== "object" || value === null) return false;
  const { id, opened, words, customized } = value as Partial<
    StoredOpenValue["value"]
  >;
  return (
    typeof id === "string" &&
    isValueWords(opened) &&
    isValueWords(words) &&
    (customized === null || isValueWords(customized))
  );
}

export function readOpenValue(
  place: string,
  ruleId: string | undefined,
): StoredOpenValue["value"] | null {
  const open = readStoredCard();
  return open?.place === place &&
    open.ruleId === ruleId &&
    isOpenValue(open.value)
    ? open.value
    : null;
}

function readKeptCards(): KeptCard[] {
  const inMemory = keptInMemory.get(draftCopyNow());
  if (inMemory) return inMemory;
  try {
    const cards: unknown = JSON.parse(
      draftStorage.getItem(KEPT_CARDS_KEY) ?? "[]",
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
      draftStorage.setItem(KEPT_CARDS_KEY, JSON.stringify(cards));
    } else {
      draftStorage.removeItem(KEPT_CARDS_KEY);
    }
    keptInMemory.delete(draftCopyNow());
  } catch {
    keptInMemory.set(draftCopyNow(), cards);
  }
}

/** The kept cards of one part of this Rule, the last one kept first. */
export function readKeptCopies(
  ruleId: string | undefined,
  group: MethodFacetGroupKey,
): MethodCardWorkingCopy[] {
  return readKeptCards()
    .filter((card) => isOf(card, ruleId) && card.copy.group === group)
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
      !isOf(card, ruleId) ||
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

function isKeptWords(words: unknown): words is KeptValueWords {
  const { details, blocks } = (words ?? {}) as Partial<KeptValueWords>;
  return (
    typeof details?.meaning === "string" &&
    typeof details.signals === "string" &&
    (blocks === null || Array.isArray(blocks))
  );
}

function isValueWords(words: unknown): words is CoreValueWords {
  return isKeptWords(words) && typeof words.label === "string";
}

function isKeptValue(value: unknown): value is KeptValue {
  if (typeof value !== "object" || value === null) return false;
  const { id, words } = value as Partial<KeptValue>;
  return typeof id === "string" && isKeptWords(words);
}

function readKeptValues(): KeptValue[] {
  const inMemory = keptValuesInMemory.get(draftCopyNow());
  if (inMemory) return inMemory;
  try {
    const values: unknown = JSON.parse(
      draftStorage.getItem(KEPT_VALUES_KEY) ?? "[]",
    );
    return Array.isArray(values) ? values.filter(isKeptValue) : [];
  } catch {
    return [];
  }
}

function writeKeptValues(values: KeptValue[]): void {
  try {
    if (values.length > 0) {
      draftStorage.setItem(KEPT_VALUES_KEY, JSON.stringify(values));
    } else {
      draftStorage.removeItem(KEPT_VALUES_KEY);
    }
    keptValuesInMemory.delete(draftCopyNow());
  } catch {
    keptValuesInMemory.set(draftCopyNow(), values);
  }
}

export function readKeptValue(
  ruleId: string | undefined,
  id: string,
): KeptValueWords | undefined {
  return readKeptValues().find(
    (value) => isOf(value, ruleId) && value.id === id,
  )?.words;
}

/** The values this Rule or draft has words for, the last one kept first. */
export function readKeptValueNames(
  ruleId: string | undefined,
): { id: string; label: string }[] {
  return readKeptValues()
    .filter((value) => isOf(value, ruleId))
    .map(({ id, words }) => ({ id, label: words.label ?? "" }))
    .reverse();
}

export function forgetKeptValue(ruleId: string | undefined, id: string): void {
  const values = readKeptValues();
  const others = values.filter(
    (value) => !isOf(value, ruleId) || value.id !== id,
  );
  if (others.length < values.length) writeKeptValues(others);
}

export function keepValue(
  ruleId: string | undefined,
  id: string,
  words: KeptValueWords,
): void {
  forgetKeptValue(ruleId, id);
  writeKeptValues([...readKeptValues(), { ruleId, id, words }]);
}

function readWordsOf(ruleId: string | undefined): unknown[] {
  const open = readStoredCard();
  return [
    ...readKeptCards().filter((card) => isOf(card, ruleId)),
    ...readKeptValues().filter((value) => isOf(value, ruleId)),
    ...(open && open.ruleId === ruleId ? [open] : []),
  ];
}

/**
 * The words on cards and values of these finished Rules and, for `undefined`,
 * of the draft in this browser, or "" when there are none.
 */
export function readCardWordsOf(ruleIds: (string | undefined)[]): string {
  const words = [...new Set(ruleIds)].flatMap(readWordsOf);
  return words.length > 0 ? JSON.stringify(words) : "";
}

/** Whether this browser holds words on cards or values of this Rule or draft. */
export function hasCardWordsOf(ruleId: string | undefined): boolean {
  return readWordsOf(ruleId).length > 0;
}

/**
 * For a browser that `userId` leaves behind: all but what waits for another
 * account. Without an account everybody's. `clearCardWordsOf` keeps the others.
 */
export function clearCardWords(userId?: string): void {
  clearOpenCard();
  const stays = (kept: Kept) =>
    userId !== undefined && isSavedFor(kept) && !isSavedFor(kept, userId);
  writeKeptCards(readKeptCards().filter(stays));
  writeKeptValues(readKeptValues().filter(stays));
}

/**
 * Clears the words of this finished Rule or, for `undefined`, of the draft in
 * this browser. Others can be the last copy: a draft saved to the account
 * leaves its words here.
 */
export function clearCardWordsOf(ruleId: string | undefined): void {
  const open = readStoredCard();
  if (open && open.ruleId === ruleId) clearOpenCard();
  writeKeptCards(readKeptCards().filter((card) => !isOf(card, ruleId)));
  writeKeptValues(readKeptValues().filter((value) => !isOf(value, ruleId)));
}

const isSameCard = (one: KeptCard, other: KeptCard) =>
  one.copy.group === other.copy.group && one.copy.cardId === other.copy.cardId;
const isSameValue = (one: KeptValue, other: KeptValue) => one.id === other.id;

/** Joins the free words and those saved for this account. The free ones are newer. */
function joinWords<T extends Kept>(
  all: T[],
  userId: string,
  savedFor: string | undefined,
  isSame: (_one: T, _other: T) => boolean,
): T[] {
  const free = all.filter((kept) => isOf(kept, undefined));
  return all
    .filter(
      (kept) =>
        !isSavedFor(kept, userId) || !free.some((other) => isSame(kept, other)),
    )
    .map((kept) =>
      isOf(kept, undefined) || isSavedFor(kept, userId)
        ? { ...kept, savedFor }
        : kept,
    );
}

/** The draft in this browser goes on in this account, and its words wait for it. */
export function saveCardWordsFor(userId: string): void {
  const open = readStoredCard();
  if (open && open.ruleId === undefined) keepOpenCard(open);
  writeKeptCards(joinWords(readKeptCards(), userId, userId, isSameCard));
  writeKeptValues(joinWords(readKeptValues(), userId, userId, isSameValue));
}

/** Call only when the draft of this account is loaded into this browser. */
export function takeBackCardWordsSavedFor(userId: string): void {
  if (!hasCardWordsSavedFor(userId)) return;
  writeKeptCards(joinWords(readKeptCards(), userId, undefined, isSameCard));
  writeKeptValues(joinWords(readKeptValues(), userId, undefined, isSameValue));
}

export function hasCardWordsSavedFor(userId: string): boolean {
  return [...readKeptCards(), ...readKeptValues()].some((kept) =>
    isSavedFor(kept, userId),
  );
}

/** Call only when the server has answered for this account that this draft is gone. */
export function clearCardWordsSavedFor(userId: string): void {
  writeKeptCards(readKeptCards().filter((card) => !isSavedFor(card, userId)));
  writeKeptValues(
    readKeptValues().filter((value) => !isSavedFor(value, userId)),
  );
}

/** What goes along when a draft moves into this account's copy. */
const goesTo = (userId: string) => (kept: Kept) =>
  !isSavedFor(kept) || isSavedFor(kept, userId);

function withJoined<T extends Kept>(
  all: T[],
  joined: T[],
  isSame: (_one: T, _other: T) => boolean,
): T[] {
  const isJoined = (kept: T) =>
    joined.some(
      (other) =>
        other.ruleId === kept.ruleId &&
        other.savedFor === kept.savedFor &&
        isSame(kept, other),
    );
  return [...all.filter((kept) => !isJoined(kept)), ...joined];
}

/**
 * Adds the words of one copy to another. The first keeps them until
 * `forgetJoinedCardWords`, so that a page closed in between loses none.
 * Returns how to take them out again, or null when the browser stored nothing.
 */
export function joinCardWords(
  from: DraftCopy,
  to: DraftCopy,
  userId: string,
): (() => void) | null {
  const [cards, values] = withDraftCopy(from, () => [
    readKeptCards().filter(goesTo(userId)),
    readKeptValues().filter(goesTo(userId)),
  ]);
  return withDraftCopy(to, () => {
    const cardsBefore = readKeptCards();
    const valuesBefore = readKeptValues();
    const undo = () =>
      withDraftCopy(to, () => {
        writeKeptCards(cardsBefore);
        writeKeptValues(valuesBefore);
      });
    if (cards.length > 0) {
      writeKeptCards(withJoined(cardsBefore, cards, isSameCard));
    }
    if (values.length > 0) {
      writeKeptValues(withJoined(valuesBefore, values, isSameValue));
    }
    if (!keptInMemory.has(to) && !keptValuesInMemory.has(to)) return undo;
    undo();
    return null;
  });
}

export function forgetJoinedCardWords(from: DraftCopy, userId: string): void {
  const stays = (kept: Kept) => !goesTo(userId)(kept);
  withDraftCopy(from, () => {
    writeKeptCards(readKeptCards().filter(stays));
    writeKeptValues(readKeptValues().filter(stays));
  });
}
