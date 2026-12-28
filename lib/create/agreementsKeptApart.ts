import type { CustomMethodCardFieldBlock } from "./customMethodCardFieldBlocks";
import { DECK_IDS, type DeckId } from "./deckTypes";
import {
  resolveCoreValueId,
  resolveMethodId,
  type ResolvedMethodId,
} from "./idAliases";
import { unusedCardId } from "./normalizePublishedDocumentForEdit";

type StoredRow = Record<string, unknown>;

export type AgreementKeptApart = {
  /** `null` for a value. */
  deck: DeckId | null;
  id: string;
  /**
   * The library card in another deck that held this agreement's words on Edit
   * before it was kept apart. Unset when Edit had dropped them.
   */
  shownAs?: ResolvedMethodId;
};

function rowsOf(value: unknown): StoredRow[] {
  return Array.isArray(value)
    ? value.filter((row): row is StoredRow => !!row && typeof row === "object")
    : [];
}

function textOf(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

/** Ids whose card or value already goes by its new id, or is the first to get it. */
function idsThatTakeTheNewId(
  ids: readonly string[],
  newIdOf: (_id: string) => string | null,
): Set<string> {
  const takenBy = new Map<string, string>();
  for (const id of ids) {
    const next = newIdOf(id);
    if (next && (next === id || !takenBy.has(next))) takenBy.set(next, id);
  }
  return new Set(takenBy.values());
}

/**
 * When the decks were remade some agreements and values became one, some moved
 * to another deck and one was cut. A draft follows the deck, but a finished
 * Rule holds what people agreed to: following the deck would drop the second of
 * two, or the parts the other deck has no name for. Those get an id of their
 * own here, so they stay where they were as the community's own, word for word.
 */
export function withAgreementsKeptApart(document: Record<string, unknown>): {
  document: Record<string, unknown>;
  keptApart: AgreementKeptApart[];
} {
  const selections = (document.methodSelections ?? {}) as Record<
    string,
    unknown
  >;
  const parts = (document.customMethodCardFieldBlocksById ?? {}) as Record<
    string,
    CustomMethodCardFieldBlock[]
  >;
  const values = rowsOf(document.coreValues);
  const cards = DECK_IDS.flatMap((deck) =>
    rowsOf(selections[deck]).map((row) => ({ deck, id: textOf(row.id) })),
  );
  const taken = new Set([
    ...cards.map(({ id }) => id),
    ...values.map((row) => textOf(row.chipId)),
    ...Object.keys(parts),
  ]);
  const keptApart: AgreementKeptApart[] = [];
  const copiedParts: typeof parts = {};
  const leftIds = new Set<string>();
  const stillUsed = new Set<string>();

  const keepApart = (
    deck: DeckId | null,
    row: StoredRow,
    idKey: "id" | "chipId",
    shownAs?: ResolvedMethodId,
  ): StoredRow => {
    const id = unusedCardId(textOf(row.label), taken);
    taken.add(id);
    keptApart.push({ deck, id, ...(shownAs ? { shownAs } : {}) });
    const storedId = textOf(row[idKey]);
    leftIds.add(storedId);
    const ownParts = parts[storedId];
    if (ownParts) copiedParts[id] = ownParts;
    return { ...row, [idKey]: id };
  };

  const keptSelections = { ...selections };
  for (const deck of DECK_IDS) {
    if (!Array.isArray(selections[deck])) continue;
    const staying = idsThatTakeTheNewId(
      cards.filter((card) => card.deck === deck).map(({ id }) => id),
      (id) => {
        const next = resolveMethodId(deck, id);
        return next?.deck === deck ? next.id : null;
      },
    );
    keptSelections[deck] = rowsOf(selections[deck]).map((row) => {
      const id = textOf(row.id);
      if (!id || staying.has(id)) {
        stillUsed.add(id);
        return row;
      }
      const next = resolveMethodId(deck, id);
      const isMoved = next !== null && next.deck !== deck;
      const wasDropped =
        !isMoved ||
        cards.some(
          (card) =>
            card.deck === next.deck &&
            resolveMethodId(card.deck, card.id)?.id === next.id,
        );
      return keepApart(deck, row, "id", wasDropped ? undefined : next);
    });
  }

  const stayingValues = idsThatTakeTheNewId(
    values.map((row) => textOf(row.chipId)),
    resolveCoreValueId,
  );
  const keptValues = values.map((row) => {
    const id = textOf(row.chipId);
    if (!id || stayingValues.has(id)) {
      stillUsed.add(id);
      return row;
    }
    return keepApart(null, row, "chipId");
  });

  if (keptApart.length === 0) return { document, keptApart };
  // Left under the old id they would move onto the card that has the new one.
  const keptParts = Object.fromEntries(
    Object.entries(parts).filter(
      ([id]) => stillUsed.has(id) || !leftIds.has(id),
    ),
  );
  return {
    document: {
      ...document,
      methodSelections: keptSelections,
      coreValues: keptValues,
      ...(Object.keys(parts).length > 0
        ? {
            customMethodCardFieldBlocksById: { ...keptParts, ...copiedParts },
          }
        : {}),
    },
    keptApart,
  };
}
