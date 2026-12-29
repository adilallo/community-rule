import type { CreateFlowState } from "../../app/(app)/create/types";
import idAliasesFile from "../../data/create/customRule/_idAliases.json";
import type { DeckId } from "./deckTypes";
import { DECK_IDS } from "./deckTypes";
import { SAVED_CORE_VALUES } from "./savedCoreValues";

type MovedTo = { deck: string; id: string };
type MethodAlias =
  | string
  | {
      target: string | null;
      movedTo?: MovedTo[];
    };

type IdAliasesFile = {
  methods: Record<string, Record<string, MethodAlias>>;
  coreValues: {
    oldPositionToNewId: Record<string, string | null>;
  };
};

const aliases = idAliasesFile as IdAliasesFile;

const CORE_VALUE_LABEL_BY_ID = new Map(
  SAVED_CORE_VALUES.map((value) => [value.id, value.label]),
);

function isDeckId(value: string): value is DeckId {
  return (DECK_IDS as readonly string[]).includes(value);
}

export type ResolvedMethodId = { deck: DeckId; id: string };

/**
 * Old card id → new card id. A cut card follows `movedTo` when that card
 * lives in a deck. `null` means the card was cut and has nowhere to go.
 */
export function resolveMethodId(
  deck: DeckId,
  id: string,
): ResolvedMethodId | null {
  const raw = aliases.methods[deck]?.[id];
  if (raw === undefined) return { deck, id };
  if (typeof raw === "string") return { deck, id: raw };
  if (typeof raw.target === "string" && raw.target.length > 0) {
    return { deck, id: raw.target };
  }
  const moved = raw.movedTo?.find((row) => isDeckId(row.deck));
  if (moved && isDeckId(moved.deck)) return { deck: moved.deck, id: moved.id };
  return null;
}

/** Old 1-based core-value position → stable id. `null` means the value was cut. */
export function resolveCoreValueId(id: string): string | null {
  if (Object.prototype.hasOwnProperty.call(aliases.coreValues.oldPositionToNewId, id)) {
    return aliases.coreValues.oldPositionToNewId[id] ?? null;
  }
  return id;
}

/** Ids whose card or value already goes by its new id, or is the first to get it. */
export function idsThatTakeTheNewId(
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
 * Several old values became one. The entry already under the new id wins, then
 * the picked value's, so a leftover never replaces words the group still uses.
 */
function pickCoreValueSource(
  ids: readonly string[],
  pickedIds: readonly string[],
): Map<string, string> {
  const picked = new Set(pickedIds);
  const rank = (id: string) =>
    resolveCoreValueId(id) === id ? 0 : picked.has(id) ? 1 : 2;
  const sourceByNewId = new Map<string, string>();
  for (const id of ids) {
    const next = resolveCoreValueId(id);
    if (!next) continue;
    const current = sourceByNewId.get(next);
    if (current === undefined || rank(id) < rank(current)) {
      sourceByNewId.set(next, id);
    }
  }
  return sourceByNewId;
}

/** Move a record keyed by core-value id onto the stable ids. Other keys stay. */
export function remapCoreValueRecord<T>(
  record: Record<string, T>,
  pickedIds: readonly string[] = [],
): Record<string, T> {
  const out: Record<string, T> = {};
  for (const [next, id] of pickCoreValueSource(Object.keys(record), pickedIds)) {
    out[next] = record[id];
  }
  return out;
}

function remapIdList(
  ids: string[],
  deck: DeckId,
  into: Map<DeckId, string[]>,
): void {
  for (const id of ids) {
    const next = resolveMethodId(deck, id);
    if (!next) continue;
    const list = into.get(next.deck) ?? [];
    if (!list.includes(next.id)) list.push(next.id);
    into.set(next.deck, list);
  }
}

const METHOD_ID_KEYS = {
  decisionApproaches: "selectedDecisionApproachIds",
  membership: "selectedMembershipMethodIds",
  conflictManagement: "selectedConflictManagementIds",
  communication: "selectedCommunicationMethodIds",
} as const satisfies Record<DeckId, keyof CreateFlowState>;

const DETAIL_KEYS = {
  decisionApproaches: "decisionApproachDetailsById",
  membership: "membershipMethodDetailsById",
  conflictManagement: "conflictManagementDetailsById",
  communication: "communicationMethodDetailsById",
} as const satisfies Record<DeckId, keyof CreateFlowState>;

function pickedMethodIds(state: CreateFlowState, deck: DeckId): string[] {
  const ids = state[METHOD_ID_KEYS[deck]];
  return Array.isArray(ids) ? ids : [];
}

/**
 * Names and added parts are keyed by card id alone, and one old id can mean a
 * different card in each deck. Only a deck that uses the card can say where it
 * went. What is already under the new id wins, then a picked card's.
 */
function moveCardRecord<T>(
  record: Record<string, T>,
  state: CreateFlowState,
): Record<string, T> {
  const out = remapCoreValueRecord(record, state.selectedCoreValueIds);
  const used = [
    ...DECK_IDS.map((deck) => [deck, pickedMethodIds(state, deck)] as const),
    ...DECK_IDS.map(
      (deck) => [deck, Object.keys(state[DETAIL_KEYS[deck]] ?? {})] as const,
    ),
  ];
  for (const [deck, ids] of used) {
    for (const id of ids) {
      const next = resolveMethodId(deck, id);
      if (record[id] === undefined || !next || next.id === id) continue;
      delete out[id];
      out[next.id] ??= record[id];
    }
  }
  return out;
}

/**
 * Remap saved method and core-value ids onto the remade decks.
 * Safe to run more than once: stable ids pass through.
 */
export function migrateSavedDeckIds(
  state: CreateFlowState,
): CreateFlowState {
  const byDeck = new Map<DeckId, string[]>();
  for (const deck of DECK_IDS) {
    remapIdList(pickedMethodIds(state, deck), deck, byDeck);
  }

  const detailsByDeck = new Map<DeckId, Record<string, unknown>>();
  const savedDetails = DECK_IDS.flatMap((deck) => {
    const picked = pickedMethodIds(state, deck);
    return Object.entries(state[DETAIL_KEYS[deck]] ?? {}).map(([id, value]) => {
      const next = resolveMethodId(deck, id);
      const rank = next?.id === id ? 0 : picked.includes(id) ? 1 : 2;
      return { next, value, rank };
    });
  });
  for (const { next, value } of savedDetails.sort((a, b) => a.rank - b.rank)) {
    if (!next) continue;
    const details = detailsByDeck.get(next.deck) ?? {};
    details[next.id] ??= value;
    detailsByDeck.set(next.deck, details);
  }
  const detailsOut: Partial<CreateFlowState> = {};
  for (const deck of DECK_IDS) {
    if (!detailsByDeck.has(deck) && state[DETAIL_KEYS[deck]] === undefined) continue;
    (detailsOut as Record<string, unknown>)[DETAIL_KEYS[deck]] =
      detailsByDeck.get(deck) ?? {};
  }

  const coreIds: string[] = [];
  const seenValues = new Set<string>();
  for (const id of state.selectedCoreValueIds ?? []) {
    const next = resolveCoreValueId(id);
    if (!next || seenValues.has(next)) continue;
    seenValues.add(next);
    coreIds.push(next);
  }

  const pickedValueIds = state.selectedCoreValueIds ?? [];
  const coreDetails = state.coreValueDetailsByChipId;
  const blocks = state.customMethodCardFieldBlocksById;
  const meta = state.customMethodCardMetaById;

  // Editing a published Rule must not reword values the community agreed to.
  const keepsPublishedNames = Boolean(state.editingPublishedRuleId);
  const rows = state.coreValuesChipsSnapshot;
  const rowById = new Map(rows?.map((row) => [row.id, row]));
  const snapshot =
    rows &&
    [...pickCoreValueSource([...rowById.keys()], pickedValueIds)].map(
      ([id, savedId]) => {
        const row = rowById.get(savedId)!;
        // Only Customize renames a deck value, and it always saves fields with it.
        const renamed = Boolean(blocks?.[savedId] ?? blocks?.[id]);
        const deckLabel =
          renamed || keepsPublishedNames
            ? undefined
            : CORE_VALUE_LABEL_BY_ID.get(id);
        return { ...row, id, label: deckLabel ?? row.label };
      },
    );

  const methodPatch: Partial<CreateFlowState> = {};
  for (const deck of DECK_IDS) {
    const key = METHOD_ID_KEYS[deck];
    if (state[key] !== undefined || byDeck.has(deck)) {
      (methodPatch as Record<string, unknown>)[key] = byDeck.get(deck) ?? [];
    }
  }

  return {
    ...state,
    ...methodPatch,
    ...detailsOut,
    ...(state.selectedCoreValueIds
      ? { selectedCoreValueIds: coreIds }
      : {}),
    ...(snapshot ? { coreValuesChipsSnapshot: snapshot } : {}),
    ...(coreDetails
      ? {
          coreValueDetailsByChipId: remapCoreValueRecord(
            coreDetails,
            pickedValueIds,
          ),
        }
      : {}),
    ...(blocks
      ? { customMethodCardFieldBlocksById: moveCardRecord(blocks, state) }
      : {}),
    ...(meta ? { customMethodCardMetaById: moveCardRecord(meta, state) } : {}),
  };
}
