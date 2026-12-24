import type { CreateFlowState } from "../../app/(app)/create/types";
import idAliasesFile from "../../data/create/customRule/_idAliases.json";
import coreValuesMessages from "../../messages/en/create/customRule/coreValues.json";
import type { DeckId } from "./deckTypes";
import { DECK_IDS } from "./deckTypes";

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
  coreValuesMessages.values.map((value) => [value.id, value.label]),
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
  ids: string[] | undefined,
  deck: DeckId,
  into: Map<DeckId, string[]>,
): void {
  if (!ids) return;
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

/**
 * Remap saved method and core-value ids onto the remade decks.
 * Safe to run more than once: stable ids pass through.
 */
export function migrateSavedDeckIds(
  state: CreateFlowState,
): CreateFlowState {
  const byDeck = new Map<DeckId, string[]>();
  for (const deck of DECK_IDS) {
    const key = METHOD_ID_KEYS[deck];
    const ids = state[key];
    remapIdList(Array.isArray(ids) ? (ids as string[]) : undefined, deck, byDeck);
  }

  const detailsByDeck = new Map<DeckId, Record<string, unknown>>();
  for (const deck of DECK_IDS) {
    const key = DETAIL_KEYS[deck];
    const details = state[key];
    if (!details || typeof details !== "object") continue;
    for (const [id, value] of Object.entries(details as Record<string, unknown>)) {
      const resolved = resolveMethodId(deck, id);
      if (!resolved) continue;
      const next = detailsByDeck.get(resolved.deck) ?? {};
      if (next[resolved.id] === undefined) next[resolved.id] = value;
      detailsByDeck.set(resolved.deck, next);
    }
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
      ? {
          customMethodCardFieldBlocksById: remapCoreValueRecord(
            blocks,
            pickedValueIds,
          ),
        }
      : {}),
  };
}
