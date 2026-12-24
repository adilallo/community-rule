import type {
  CommunityStructureChipSnapshotRow,
  CoreValueDetailEntry,
  CreateFlowState,
} from "../../app/(app)/create/types";
import {
  duplicateMethodCardTitle,
  omitIdFromStringRecord,
} from "./duplicateMethodCardModalDraft";
import { moveFacetSelectionIdToFront } from "./methodCardSelectionOrder";

export const MAX_SELECTED_CORE_VALUES = 6;

/**
 * What "Add to Rule" and Save write for one value. Opening a value must write
 * nothing: a reload keeps whatever the draft holds, so a pick saved early stays
 * even when the person never added it. Returns null when six are already picked.
 */
export function addCoreValueToDraft(
  state: CreateFlowState,
  value: { id: string; label: string; details: CoreValueDetailEntry },
): Partial<CreateFlowState> | null {
  const { id, label, details } = value;
  const picked = state.selectedCoreValueIds ?? [];
  const isPicked = picked.includes(id);
  if (!isPicked && picked.length >= MAX_SELECTED_CORE_VALUES) return null;

  const rows = state.coreValuesChipsSnapshot ?? [];
  const row: CommunityStructureChipSnapshotRow = {
    id,
    label,
    state: "selected",
  };
  return {
    selectedCoreValueIds: isPicked
      ? picked
      : moveFacetSelectionIdToFront(picked, id),
    coreValuesChipsSnapshot: rows.some((saved) => saved.id === id)
      ? rows.map((saved) => (saved.id === id ? row : saved))
      : [row, ...rows],
    coreValueDetailsByChipId: {
      ...(state.coreValueDetailsByChipId ?? {}),
      [id]: details,
    },
  };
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

/** A value people wrote stays in the list when it is no longer picked. */
export function unpickCoreValueInDraft(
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

/** Clone a core value chip with a suffixed label; returns null when at capacity. */
export function duplicateCoreValueChipInDraft(
  state: CreateFlowState,
  chipId: string,
  duplicateTitleSuffix: string,
): {
  patch: Partial<CreateFlowState>;
  newId: string;
  newLabel: string;
} | null {
  const sel = [...(state.selectedCoreValueIds ?? [])];
  if (sel.length >= MAX_SELECTED_CORE_VALUES) {
    return null;
  }
  const snap = state.coreValuesChipsSnapshot ?? [];
  const row = snap.find((r) => r.id === chipId);
  if (!row) {
    return null;
  }
  const rawLabel =
    typeof row.label === "string" && row.label.trim().length > 0
      ? row.label.trim()
      : chipId;
  const newId = crypto.randomUUID();
  const newLabel = duplicateMethodCardTitle(rawLabel, duplicateTitleSuffix);
  const newRow: CommunityStructureChipSnapshotRow = {
    id: newId,
    label: newLabel,
    state: "selected",
  };

  const nextSnap = [...snap, newRow];
  const inherited = state.coreValueDetailsByChipId?.[chipId];
  const nextDetails =
    inherited !== undefined
      ? {
          ...(state.coreValueDetailsByChipId ?? {}),
          [newId]: structuredClone(inherited),
        }
      : { ...(state.coreValueDetailsByChipId ?? {}) };
  const inheritedBlocks = state.customMethodCardFieldBlocksById?.[chipId];

  return {
    newId,
    newLabel,
    patch: {
      coreValuesChipsSnapshot: nextSnap,
      selectedCoreValueIds: moveFacetSelectionIdToFront(sel, newId),
      ...(Object.keys(nextDetails).length > 0
        ? { coreValueDetailsByChipId: nextDetails }
        : {}),
      ...(inheritedBlocks !== undefined
        ? {
            customMethodCardFieldBlocksById: {
              ...(state.customMethodCardFieldBlocksById ?? {}),
              [newId]: structuredClone(inheritedBlocks),
            },
          }
        : {}),
    },
  };
}
