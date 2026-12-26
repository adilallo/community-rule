import type {
  CommunityStructureChipSnapshotRow,
  CoreValueDetailEntry,
  CreateFlowState,
} from "../../app/(app)/create/types";
import type { CustomMethodCardFieldBlock } from "./customMethodCardFieldBlocks";
import { omitIdFromStringRecord } from "./duplicateMethodCardModalDraft";
import { moveFacetSelectionIdToFront } from "./methodCardSelectionOrder";

export const MAX_SELECTED_CORE_VALUES = 6;

/** The words of one value, as its dialog holds them. */
export type CoreValueWords = {
  label: string;
  details: CoreValueDetailEntry;
  /** Its sections, once Customize has written them. */
  blocks: CustomMethodCardFieldBlock[] | null;
};

function writeCoreValueWords(
  state: CreateFlowState,
  id: string,
  { label, details, blocks }: CoreValueWords,
  chipState: "selected" | "unselected",
): Partial<CreateFlowState> {
  const rows = state.coreValuesChipsSnapshot ?? [];
  const row: CommunityStructureChipSnapshotRow = {
    id,
    label,
    state: chipState,
  };
  return {
    coreValuesChipsSnapshot: rows.some((saved) => saved.id === id)
      ? rows.map((saved) => (saved.id === id ? row : saved))
      : [row, ...rows],
    coreValueDetailsByChipId: {
      ...state.coreValueDetailsByChipId,
      [id]: details,
    },
    ...(blocks?.length && {
      customMethodCardFieldBlocksById: {
        ...state.customMethodCardFieldBlocksById,
        [id]: blocks,
      },
    }),
  };
}

/**
 * What "Add to Rule" and Save write for one value. Opening a value must write
 * nothing: a reload keeps whatever the draft holds, so a pick saved early stays
 * even when the person never added it. Returns null when six are already picked.
 */
export function addCoreValueToDraft(
  state: CreateFlowState,
  id: string,
  words: CoreValueWords,
): Partial<CreateFlowState> | null {
  const picked = state.selectedCoreValueIds ?? [];
  const isPicked = picked.includes(id);
  if (!isPicked && picked.length >= MAX_SELECTED_CORE_VALUES) return null;
  return {
    ...writeCoreValueWords(state, id, words, "selected"),
    selectedCoreValueIds: isPicked
      ? picked
      : moveFacetSelectionIdToFront(picked, id),
  };
}

/**
 * Keeps the words of a value the Rule does not hold. It stands in the list of
 * values, not picked, so nothing of it goes in the Rule and it counts for none
 * of the six.
 */
export function keepCoreValueInDraft(
  state: CreateFlowState,
  id: string,
  words: CoreValueWords,
): Partial<CreateFlowState> {
  return writeCoreValueWords(state, id, words, "unselected");
}

/** Remove a chip from snapshot, selection ids, and per-chip detail overrides. */
export function removeCoreValueChipFromDraft(
  state: CreateFlowState,
  chipId: string,
): Partial<CreateFlowState> {
  const snap = state.coreValuesChipsSnapshot ?? [];
  const nextSnap = snap.filter((r) => r.id !== chipId);
  const sel = [...(state.selectedCoreValueIds ?? [])].filter((id) => id !== chipId);
  const hadDetail =
    Boolean(state.coreValueDetailsByChipId) &&
    Object.prototype.hasOwnProperty.call(state.coreValueDetailsByChipId, chipId);
  const nextDetails = hadDetail
    ? omitIdFromStringRecord(state.coreValueDetailsByChipId, chipId)
    : undefined;
  const hadBlocks =
    Boolean(state.customMethodCardFieldBlocksById) &&
    Object.prototype.hasOwnProperty.call(
      state.customMethodCardFieldBlocksById,
      chipId,
    );
  const nextBlocks = hadBlocks
    ? omitIdFromStringRecord(state.customMethodCardFieldBlocksById, chipId)
    : undefined;

  const out: Partial<CreateFlowState> = {
    coreValuesChipsSnapshot: nextSnap,
    selectedCoreValueIds: sel,
  };

  if (hadDetail) {
    out.coreValueDetailsByChipId = nextDetails;
  }
  if (hadBlocks) {
    out.customMethodCardFieldBlocksById = nextBlocks;
  }

  return out;
}

function unpickCoreValueInDraft(
  state: CreateFlowState,
  chipId: string,
): Partial<CreateFlowState> {
  return {
    selectedCoreValueIds: (state.selectedCoreValueIds ?? []).filter(
      (id) => id !== chipId,
    ),
    coreValuesChipsSnapshot: (state.coreValuesChipsSnapshot ?? []).map((row) =>
      row.id === chipId ? { ...row, state: "unselected" } : row,
    ),
  };
}

/** What Undo needs to put a deselected value back. */
export type RemovedCoreValue = {
  id: string;
  row?: CommunityStructureChipSnapshotRow;
  /** Six, or as many as a copied Rule came with. */
  mostPicked: number;
  /** The ids behind it, since others may join in front before Undo. */
  pickedAfter: string[];
  rowsAfter: string[];
  details?: CoreValueDetailEntry;
  blocks?: CustomMethodCardFieldBlock[];
};

/**
 * Takes a value out of the Rule.
 *
 * @param staysInList - For a value people wrote: the library doesn't have it,
 * so it would be gone from the list of values too.
 */
export function deselectCoreValueInDraft(
  state: CreateFlowState,
  id: string,
  staysInList: boolean,
): { patch: Partial<CreateFlowState>; removed: RemovedCoreValue } {
  const picked = state.selectedCoreValueIds ?? [];
  const rowIds = (state.coreValuesChipsSnapshot ?? []).map((row) => row.id);
  return {
    patch: staysInList
      ? unpickCoreValueInDraft(state, id)
      : removeCoreValueChipFromDraft(state, id),
    removed: {
      id,
      row: state.coreValuesChipsSnapshot?.find((row) => row.id === id),
      mostPicked: Math.max(MAX_SELECTED_CORE_VALUES, picked.length),
      pickedAfter: picked.slice(picked.indexOf(id) + 1),
      rowsAfter: rowIds.slice(rowIds.indexOf(id) + 1),
      details: state.coreValueDetailsByChipId?.[id],
      blocks: state.customMethodCardFieldBlocksById?.[id],
    },
  };
}

function insertBefore<T>(
  list: readonly T[],
  item: T,
  isBehind: (_other: T) => boolean,
): T[] {
  const index = list.findIndex(isBehind);
  return index === -1
    ? [...list, item]
    : [...list.slice(0, index), item, ...list.slice(index)];
}

/**
 * Undoes a Deselect: the value gets its old place among the picks and in the
 * list, or an untouched Rule would save as changed. Null when it is picked
 * again or others have filled the Rule.
 */
export function putBackCoreValueInDraft(
  state: CreateFlowState,
  removed: RemovedCoreValue,
): Partial<CreateFlowState> | null {
  const { id, row, pickedAfter, rowsAfter, details, blocks } = removed;
  const picked = state.selectedCoreValueIds ?? [];
  if (picked.includes(id) || picked.length >= removed.mostPicked) return null;
  const rows = state.coreValuesChipsSnapshot ?? [];
  return {
    selectedCoreValueIds: insertBefore(picked, id, (other) =>
      pickedAfter.includes(other),
    ),
    ...(row && {
      coreValuesChipsSnapshot: rows.some((saved) => saved.id === id)
        ? rows.map((saved) => (saved.id === id ? row : saved))
        : insertBefore(rows, row, (other) => rowsAfter.includes(other.id)),
    }),
    ...(details && {
      coreValueDetailsByChipId: {
        ...state.coreValueDetailsByChipId,
        [id]: details,
      },
    }),
    ...(blocks && {
      customMethodCardFieldBlocksById: {
        ...state.customMethodCardFieldBlocksById,
        [id]: blocks,
      },
    }),
  };
}
