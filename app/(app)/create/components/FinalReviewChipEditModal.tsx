"use client";

/**
 * A value opened from final review: {@link ValueDialog} with Deselect, then
 * Cancel or Save, and a kebab with Customize and, under the five-value cap,
 * Duplicate. Customize opens {@link CustomMethodCardWizard} prefilled from the
 * value. Method cards open in the shared editor instead
 * ({@link useMethodCardEditor}).
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useMessages } from "../../../contexts/MessagesContext";
import { ValueDialog } from "./ValueDialog";
import CustomMethodCardModalBody from "./CustomMethodCardModalBody";
import { buildCustomRuleModalKebabMenu } from "./customRuleModalKebabMenu";
import { useDiscardCustomizeConfirm } from "../hooks/useDiscardCustomizeConfirm";
import { useBeforeUnloadGuard } from "../../../hooks/useBeforeUnloadGuard";
import { earlierValueMeanings } from "../../../../lib/create/earlierLibraryWords";
import {
  coreValuePresetFor,
  resolveCoreValueChipIdFromLabel,
} from "../../../../lib/create/finalReviewChipPresets";
import { usesWizardFieldBlocksModalBody } from "../../../../lib/create/usesWizardFieldBlocksModalBody";
import type { CustomMethodCardFieldBlock } from "../../../../lib/create/customMethodCardFieldBlocks";
import {
  buildMethodCardWizardInitialValues,
  coreValueDetailsFromWizardFieldBlocks,
  overlayFacetPrefillValues,
} from "../../../../lib/create/methodCardWizardPrefill";
import type {
  MethodCardWizardFacetPrefill,
  MethodCardWizardInitialValues,
} from "../../../../lib/create/methodCardWizardPrefill";
import { uploadCreateFlowFile } from "../../../../lib/create/uploadToServer";
import CustomMethodCardWizard from "./CustomMethodCardWizard";
import {
  deselectCoreValueInDraft,
  duplicateCoreValueChipInDraft,
  MAX_SELECTED_CORE_VALUES,
  putBackCoreValueInDraft,
  removeCoreValueChipFromDraft,
} from "../../../../lib/create/coreValueChipFacet";
import {
  captureMethodCardCustomizeSnapshot,
  isMethodCardCustomizeSessionDirty,
  type MethodCardCustomizeSnapshot,
  type MethodCardHeaderDraft,
} from "../../../../lib/create/methodCardCustomizeSession";
import type { RemovedPick } from "../hooks/useRemovedNotice";
import type { CoreValueDetailEntry, CreateFlowState } from "../types";
import {
  forgetKeptValue,
  keepValue,
  readKeptValue,
} from "../utils/openCardStorage";

export type FinalReviewChipEditTarget = {
  /** The value's chip id. */
  overrideKey: string;
  chipLabel: string;
};

export type FinalReviewChipEditPatch = {
  overrideKey: string;
  value: CoreValueDetailEntry;
  /** When set, updates the display label for this chip id in `coreValuesChipsSnapshot`. */
  chipLabel?: string;
  customMethodCardFieldBlocks?: CustomMethodCardFieldBlock[];
};

export interface FinalReviewChipEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  target: FinalReviewChipEditTarget | null;
  state: CreateFlowState;
  onSave: (_patch: FinalReviewChipEditPatch) => void;
  replaceState: (_updater: (prev: CreateFlowState) => CreateFlowState) => void;
  onRemoved: (_pick: Omit<RemovedPick, "find">) => void;
  onInteract?: () => void;
  /** After **Duplicate**, re-point the open modal at the new chip id. */
  onEditTargetChange?: (_next: FinalReviewChipEditTarget) => void;
}

export function FinalReviewChipEditModal({
  isOpen,
  onClose,
  target,
  state,
  onSave,
  replaceState,
  onRemoved,
  onInteract,
  onEditTargetChange,
}: FinalReviewChipEditModalProps) {
  const cr = useMessages().create.customRule;
  const { meaningLabel, signalsLabel } = cr.coreValues.detailModal;
  const modalKebabMenu = cr.modalKebabMenu;
  const { confirmDiscard, confirmDialog } = useDiscardCustomizeConfirm();
  const ruleId = state.editingPublishedRuleId;

  const [draft, setDraft] = useState<CoreValueDetailEntry | null>(null);
  const [draftFieldBlocks, setDraftFieldBlocks] = useState<
    CustomMethodCardFieldBlock[] | null
  >(null);
  const [customizeHeaderDraft, setCustomizeHeaderDraft] =
    useState<MethodCardHeaderDraft | null>(null);
  const [wizardOpen, setWizardOpen] = useState(false);
  const [wizardInitialValues, setWizardInitialValues] =
    useState<MethodCardWizardInitialValues | null>(null);

  const [snapshot, setSnapshot] =
    useState<MethodCardCustomizeSnapshot<CoreValueDetailEntry> | null>(null);

  const seededTargetRef = useRef<string | null>(null);
  const pendingDuplicateRef = useRef<string | null>(null);

  useEffect(() => {
    if (!isOpen || !target) return;
    const id = target.overrideKey;
    const persisted = state.customMethodCardFieldBlocksById?.[id];
    const targetKey = JSON.stringify({
      id,
      details: state.coreValueDetailsByChipId?.[id],
      row: state.coreValuesChipsSnapshot?.find((r) => r.id === id) ?? null,
      blocks: persisted ?? null,
    });
    if (seededTargetRef.current === targetKey) {
      return;
    }

    const saved = state.coreValueDetailsByChipId?.[id];
    const seed: CoreValueDetailEntry = {
      meaning: saved?.meaning ?? "",
      signals: saved?.signals ?? "",
      ...(saved?.supportText ? { supportText: saved.supportText } : {}),
    };
    const initialBlocks =
      Array.isArray(persisted) && persisted.length > 0
        ? structuredClone(persisted)
        : null;
    const headerDraft = { title: target.chipLabel, description: "" };
    const kept = readKeptValue(state.editingPublishedRuleId, id);
    setDraft(kept?.details ?? seed);
    setCustomizeHeaderDraft(headerDraft);
    setDraftFieldBlocks(kept ? kept.blocks : initialBlocks);
    setSnapshot(
      captureMethodCardCustomizeSnapshot(seed, initialBlocks, headerDraft),
    );
    seededTargetRef.current = targetKey;
  }, [isOpen, target, state]);

  useEffect(() => {
    if (!isOpen) seededTargetRef.current = null;
  }, [isOpen]);

  const changed = useMemo(() => {
    return (
      snapshot !== null &&
      isMethodCardCustomizeSessionDirty(
        snapshot,
        draft,
        draftFieldBlocks,
        customizeHeaderDraft,
      )
    );
  }, [customizeHeaderDraft, draft, draftFieldBlocks, snapshot]);

  useBeforeUnloadGuard(isOpen && !wizardOpen && changed);

  const usesFieldBlocks = Boolean(
    target &&
    usesWizardFieldBlocksModalBody({
      valueId: target.overrideKey,
      fieldBlocksById: state.customMethodCardFieldBlocksById,
      draftFieldBlocks,
    }),
  );

  const handleFieldBlocksChange = useCallback(
    (next: CustomMethodCardFieldBlock[]) => {
      setDraftFieldBlocks(next);
      setDraft(
        (prev) => prev && coreValueDetailsFromWizardFieldBlocks(next, prev),
      );
    },
    [],
  );

  const closeWizard = useCallback(() => {
    setWizardOpen(false);
    setWizardInitialValues(null);
  }, []);

  const finalizeModalClose = useCallback(() => {
    setSnapshot(null);
    pendingDuplicateRef.current = null;
    setDraftFieldBlocks(null);
    setCustomizeHeaderDraft(null);
    closeWizard();
    onClose();
  }, [closeWizard, onClose]);

  const confirmDiscardDraft = useCallback(async () => {
    const mayLeave = await confirmDiscard(
      true,
      snapshot,
      draft,
      draftFieldBlocks,
      customizeHeaderDraft,
    );
    if (mayLeave && target) forgetKeptValue(ruleId, target.overrideKey);
    return mayLeave;
  }, [
    confirmDiscard,
    customizeHeaderDraft,
    draft,
    draftFieldBlocks,
    ruleId,
    snapshot,
    target,
  ]);

  const handleModalClose = useCallback(async () => {
    if (!(await confirmDiscardDraft())) return;
    const duplicateId = pendingDuplicateRef.current;
    if (duplicateId) {
      replaceState((prev) => ({
        ...prev,
        ...removeCoreValueChipFromDraft(prev, duplicateId),
      }));
    }
    finalizeModalClose();
  }, [confirmDiscardDraft, finalizeModalClose, replaceState]);

  const facetPrefillFor = useCallback(
    (value: CoreValueDetailEntry): MethodCardWizardFacetPrefill => ({
      group: "coreValues",
      draft: value,
      headings: { meaning: meaningLabel, signals: signalsLabel },
    }),
    [meaningLabel, signalsLabel],
  );

  const handleCustomize = useCallback(() => {
    onInteract?.();
    if (!target) return;
    const value = draft ?? coreValuePresetFor(target.overrideKey);
    setWizardInitialValues(
      buildMethodCardWizardInitialValues({
        cardId: target.overrideKey,
        fallbackTitle: target.chipLabel,
        fallbackDescription: value.supportText?.trim() || "",
        meta: {},
        persistedBlocks: state.customMethodCardFieldBlocksById,
        draftFieldBlocks: null,
        facetPrefill: facetPrefillFor(value),
      }),
    );
    setWizardOpen(true);
  }, [
    draft,
    facetPrefillFor,
    onInteract,
    state.customMethodCardFieldBlocksById,
    target,
  ]);

  const handleRemove = () => {
    if (!target || !draft) return;
    onInteract?.();
    const { overrideKey: id, chipLabel: name } = target;
    const { patch, removed } = deselectCoreValueInDraft(
      state,
      id,
      !coreValuePresetFor(id).meaning && pendingDuplicateRef.current !== id,
    );
    replaceState((prev) => ({ ...prev, ...patch }));
    forgetKeptValue(ruleId, id);
    finalizeModalClose();
    onRemoved({
      name,
      putBack: (now) => putBackCoreValueInDraft(now, removed),
      onUndo: changed
        ? () =>
            keepValue(ruleId, id, { details: draft, blocks: draftFieldBlocks })
        : undefined,
    });
  };

  const canDuplicate =
    (state.editingPublishedRuleId?.trim() ?? "") === "" &&
    (state.selectedCoreValueIds ?? []).length < MAX_SELECTED_CORE_VALUES;

  const handleDuplicate = useCallback(async () => {
    if (!target || !draft || !canDuplicate) return;
    if (!(await confirmDiscardDraft())) return;
    onInteract?.();
    const priorDuplicate = pendingDuplicateRef.current;
    let outcome: ReturnType<typeof duplicateCoreValueChipInDraft> | null = null;
    replaceState((prev) => {
      const base =
        priorDuplicate != null
          ? { ...prev, ...removeCoreValueChipFromDraft(prev, priorDuplicate) }
          : prev;
      const res = duplicateCoreValueChipInDraft(
        base,
        target.overrideKey,
        modalKebabMenu.duplicateTitleSuffix,
      );
      if (!res) {
        return prev;
      }
      outcome = res;
      return { ...base, ...res.patch };
    });
    if (!outcome) {
      return;
    }
    setSnapshot(null);
    setDraftFieldBlocks(null);
    setCustomizeHeaderDraft(null);
    pendingDuplicateRef.current = outcome.newId;
    seededTargetRef.current = null;
    setDraft(structuredClone(draft));
    onEditTargetChange?.({
      overrideKey: outcome.newId,
      chipLabel: outcome.newLabel,
    });
  }, [
    canDuplicate,
    confirmDiscardDraft,
    draft,
    modalKebabMenu.duplicateTitleSuffix,
    onEditTargetChange,
    onInteract,
    replaceState,
    target,
  ]);

  const kebabMenuItems = useMemo(
    () =>
      target
        ? buildCustomRuleModalKebabMenu(modalKebabMenu, {
            showCustomize: true,
            onCustomize: handleCustomize,
            onDuplicate: canDuplicate ? handleDuplicate : undefined,
          })
        : undefined,
    [canDuplicate, handleCustomize, handleDuplicate, modalKebabMenu, target],
  );

  const handleSave = useCallback(() => {
    if (!target || !draft || !changed) {
      return;
    }
    onInteract?.();
    const existingBlocks =
      draftFieldBlocks && draftFieldBlocks.length > 0
        ? draftFieldBlocks
        : state.customMethodCardFieldBlocksById?.[target.overrideKey];
    forgetKeptValue(ruleId, target.overrideKey);
    onSave({
      overrideKey: target.overrideKey,
      value: structuredClone(draft),
      ...(existingBlocks && existingBlocks.length > 0
        ? {
            customMethodCardFieldBlocks: overlayFacetPrefillValues(
              existingBlocks,
              facetPrefillFor(draft),
            ),
          }
        : {}),
    });
    setSnapshot(
      captureMethodCardCustomizeSnapshot(
        draft,
        draftFieldBlocks,
        customizeHeaderDraft ?? { title: target.chipLabel, description: "" },
      ),
    );
    pendingDuplicateRef.current = null;
  }, [
    changed,
    customizeHeaderDraft,
    draft,
    draftFieldBlocks,
    facetPrefillFor,
    onInteract,
    onSave,
    ruleId,
    state.customMethodCardFieldBlocksById,
    target,
  ]);

  const handleFinalizeWizard = useCallback(
    ({
      title,
      description,
      fieldBlocks,
    }: {
      title: string;
      description: string;
      fieldBlocks: CustomMethodCardFieldBlock[];
    }) => {
      if (!target || !draft) {
        return;
      }
      onInteract?.();
      const supportText = description.trim();
      const value: CoreValueDetailEntry = {
        ...coreValueDetailsFromWizardFieldBlocks(fieldBlocks, draft),
        ...(supportText.length > 0 ? { supportText } : {}),
      };
      forgetKeptValue(ruleId, target.overrideKey);
      onSave({
        overrideKey: target.overrideKey,
        value,
        chipLabel: title,
        customMethodCardFieldBlocks: structuredClone(fieldBlocks),
      });
      setDraft(value);
      setDraftFieldBlocks(structuredClone(fieldBlocks));
      setSnapshot(
        captureMethodCardCustomizeSnapshot(value, fieldBlocks, {
          title,
          description,
        }),
      );
      closeWizard();
    },
    [closeWizard, draft, onInteract, onSave, ruleId, target],
  );

  const libraryId = target
    ? libraryValueId(target.overrideKey, target.chipLabel)
    : null;

  return (
    <>
      <ValueDialog
        isOpen={isOpen && !wizardOpen}
        valueLabel={target?.chipLabel ?? ""}
        session="editing"
        draft={draft ?? { meaning: "", signals: "" }}
        onDraftChange={setDraft}
        generateDraft={libraryId ? coreValuePresetFor(libraryId) : undefined}
        earlierMeanings={earlierValueMeanings(libraryId)}
        onClose={() => {
          void handleModalClose();
        }}
        onConfirm={handleSave}
        onDeselect={handleRemove}
        changed={changed}
        kebabTriggerAriaLabel={modalKebabMenu.triggerAriaLabel}
        kebabMenuAriaLabel={modalKebabMenu.menuAriaLabel}
        kebabMenuItems={kebabMenuItems}
        ariaLabel={target?.chipLabel || "Edit chip details"}
      >
        {usesFieldBlocks && target ? (
          <CustomMethodCardModalBody
            cardId={target.overrideKey}
            blocksById={state.customMethodCardFieldBlocksById}
            blocksOverride={draftFieldBlocks ?? undefined}
            showPolicyContentLockupWhenNoBlocks={false}
            onFieldBlocksChange={
              draftFieldBlocks === null ? undefined : handleFieldBlocksChange
            }
          />
        ) : undefined}
      </ValueDialog>
      <CustomMethodCardWizard
        isOpen={wizardOpen}
        onClose={closeWizard}
        initialValues={wizardInitialValues}
        onFinalize={handleFinalizeWizard}
        onPersistCustomUploadFile={(file) =>
          uploadCreateFlowFile(file, "customMethodAttachment")
        }
      />
      {confirmDialog}
    </>
  );
}

function libraryValueId(chipId: string, label: string): string | null {
  return coreValuePresetFor(chipId).meaning
    ? chipId
    : resolveCoreValueChipIdFromLabel(label);
}
