"use client";

import {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
  type CSSProperties,
} from "react";
import { useSearchParams } from "next/navigation";
import Button from "../../../../components/buttons/Button";
import Chip from "../../../../components/controls/Chip";
import { useMessages } from "../../../../contexts/MessagesContext";
import { buildCoreValueChipOptionsFromDraft } from "../../../../../lib/create/coreValueChipOptionsFromDraft";
import {
  findCoreValueByName,
  matchCoreValues,
} from "../../../../../lib/create/coreValueSearch";
import { useCreateFlow } from "../../context/CreateFlowContext";
import { useShownAfterDialog } from "../../hooks/useShownAfterDialog";
import { useAsyncConfirm } from "../../../../hooks/useAsyncConfirm";
import { useBeforeUnloadGuard } from "../../../../hooks/useBeforeUnloadGuard";
import type { CoreValueDetailEntry } from "../../types";
import { parseReviewReturnSearchParam } from "../../utils/flowSteps";
import { CreateFlowHeaderLockup } from "../../components/CreateFlowHeaderLockup";
import { CreateFlowTwoColumnSelectShell } from "../../components/CreateFlowTwoColumnSelectShell";
import CustomMethodCardModalBody from "../../components/CustomMethodCardModalBody";
import { ValueDialog } from "../../components/ValueDialog";
import CustomMethodCardWizard from "../../components/CustomMethodCardWizard";
import { usesWizardFieldBlocksModalBody } from "../../../../../lib/create/usesWizardFieldBlocksModalBody";
import { buildCustomRuleModalKebabMenu } from "../../components/customRuleModalKebabMenu";
import {
  addCoreValueToDraft,
  deselectCoreValueInDraft,
  MAX_SELECTED_CORE_VALUES,
  putBackCoreValueInDraft,
} from "../../../../../lib/create/coreValueChipFacet";
import { duplicateMethodCardTitle } from "../../../../../lib/create/duplicateMethodCardModalDraft";
import { isRetiredCoreValue } from "../../../../../lib/create/savedCoreValues";
import {
  buildMethodCardWizardInitialValues,
  coreValueDetailsFromWizardFieldBlocks,
  overlayFacetPrefillValues,
  type MethodCardWizardInitialValues,
} from "../../../../../lib/create/methodCardWizardPrefill";
import type { CustomMethodCardFieldBlock } from "../../../../../lib/create/customMethodCardFieldBlocks";
import { uploadCreateFlowFile } from "../../../../../lib/create/uploadToServer";
import { isTemplateCreatePath } from "../../../../../lib/create/templatePath";
import { useFullPicks } from "../../hooks/useFullPicks";
import { useRemovedNotice } from "../../hooks/useRemovedNotice";
import {
  forgetKeptValue,
  keepValue,
  readKeptValue,
} from "../../utils/openCardStorage";
import { CoreValuesTools, type CoreValuesField } from "./CoreValuesTools";

/** `pending` is a value the Rule does not hold yet: closing it writes nothing. */
type ModalSession = "pending" | "editing";

/** Row in `coreValues.json` `values`. */
type CoreValuePresetJson = {
  id: string;
  label: string;
  meaning?: string;
  signals?: string;
};

type CoreValuePreset = {
  id: string;
  label: string;
  meaning: string;
  signals: string;
};

function normalizeCoreValuePresets(
  values: readonly CoreValuePresetJson[],
): CoreValuePreset[] {
  return values.map((v) => ({
    id: v.id,
    label: v.label,
    meaning: typeof v.meaning === "string" ? v.meaning : "",
    signals: typeof v.signals === "string" ? v.signals : "",
  }));
}

const EMPTY_DETAIL: CoreValueDetailEntry = { meaning: "", signals: "" };

function coreValueItemId(id: string): string {
  return `core-value-${id}`;
}

function findChip(id: string): HTMLElement | null | undefined {
  return document.getElementById(coreValueItemId(id))?.querySelector("button");
}

/**
 * Create Custom, core values. Figma: "Flow - Values" (20264:68378), and
 * "A4e Values, search and write" (26763:467393) for the row above the values.
 */
export function CoreValuesSelectScreen() {
  const m = useMessages();
  const cv = m.create.customRule.coreValues;
  const modalKebabMenu = m.create.customRule.modalKebabMenu;
  const presets = useMemo(
    () =>
      normalizeCoreValuePresets([
        ...cv.values,
        ...cv.retiredValues,
      ] as CoreValuePresetJson[]),
    [cv.values, cv.retiredValues],
  );

  const { requestConfirm, confirmDialog } = useAsyncConfirm();
  const { markCreateFlowInteraction, replaceState, state } = useCreateFlow();
  const { showRemoved, notice } = useRemovedNotice();
  const ruleId = state.editingPublishedRuleId;
  const opensFromReview =
    parseReviewReturnSearchParam(useSearchParams()) !== null;
  // Values the Rule or its template already holds would be lost among the rest.
  const picksFirst = opensFromReview || isTemplateCreatePath(state);

  const [initialDraft, setInitialDraft] = useState<{
    details: CoreValueDetailEntry;
    blocks: CustomMethodCardFieldBlock[] | null;
  } | null>(null);

  const coreValueOptions = useMemo(() => {
    const options = buildCoreValueChipOptionsFromDraft(
      presets,
      state.coreValuesChipsSnapshot,
      state.selectedCoreValueIds,
    ).filter(
      (option) =>
        option.state !== "custom" &&
        (option.state === "selected" || !isRetiredCoreValue(option.id)),
    );
    const presetIds = new Set(presets.map((preset) => preset.id));
    const ordered = [
      ...options.filter((option) => !presetIds.has(option.id)),
      ...options
        .filter((option) => presetIds.has(option.id))
        .sort((a, b) =>
          a.label.localeCompare(b.label, "en", { sensitivity: "base" }),
        ),
    ];
    if (!picksFirst) return ordered;
    const picked = (state.selectedCoreValueIds ?? []).flatMap(
      (id) => ordered.find((option) => option.id === id) ?? [],
    );
    return [...picked, ...ordered.filter((option) => !picked.includes(option))];
  }, [
    picksFirst,
    presets,
    state.coreValuesChipsSnapshot,
    state.selectedCoreValueIds,
  ]);

  const [activeModalChipId, setActiveModalChipId] = useState<string | null>(
    null,
  );
  const [modalSession, setModalSession] = useState<ModalSession | null>(null);
  const [modalChipLabel, setModalChipLabel] = useState("");
  const [draft, setDraft] = useState<CoreValueDetailEntry>(EMPTY_DETAIL);
  const [addCustomWizardOpen, setAddCustomWizardOpen] = useState(false);
  const [wizardCustomizeChipId, setWizardCustomizeChipId] = useState<
    string | null
  >(null);
  const [wizardInitialValues, setWizardInitialValues] =
    useState<MethodCardWizardInitialValues | null>(null);
  const [draftFieldBlocks, setDraftFieldBlocks] = useState<
    CustomMethodCardFieldBlock[] | null
  >(null);
  const [customizedPending, setCustomizedPending] = useState(false);
  const [removedId, setRemovedId] = useState<string | null>(null);
  const [field, setField] = useState<CoreValuesField | null>(null);
  const [fieldText, setFieldText] = useState("");
  const shownOptions = useShownAfterDialog(
    coreValueOptions,
    activeModalChipId !== null,
  );
  const closeField = () => {
    setField(null);
    setFieldText("");
  };
  const optionsRef = useRef<HTMLDivElement>(null);
  // Fewer results would center lower and take the field away from the typist.
  const [heldHeight, setHeldHeight] = useState(0);
  const typedNameRef = useRef(false);
  const focusAfterRef = useRef<string | null>(null);

  // No dependencies: the new chip is there only once the draft has it.
  useEffect(() => {
    if (!focusAfterRef.current || shownOptions !== coreValueOptions) return;
    findChip(focusAfterRef.current)?.focus();
    focusAfterRef.current = null;
  });

  /** Default meaning/signals from `coreValues.json` `values`. */
  const getPresetTexts = useCallback(
    (chipId: string | null): CoreValueDetailEntry => {
      const row = presets.find((p) => p.id === chipId);
      if (!row) return EMPTY_DETAIL;
      return { meaning: row.meaning, signals: row.signals };
    },
    [presets],
  );

  const getInitialTexts = useCallback(
    (chipId: string): CoreValueDetailEntry => {
      const saved = state.coreValueDetailsByChipId?.[chipId];
      if (!saved) return EMPTY_DETAIL;
      return {
        meaning: saved.meaning,
        signals: saved.signals,
        ...(saved.supportText ? { supportText: saved.supportText } : {}),
      };
    },
    [state.coreValueDetailsByChipId],
  );

  const openModal = useCallback(
    (
      chipId: string,
      session: ModalSession,
      valueLabel: string,
      seed?: {
        details: CoreValueDetailEntry;
        blocks: CustomMethodCardFieldBlock[] | undefined;
      },
    ) => {
      const initial = seed?.details ?? getInitialTexts(chipId);
      const persisted = seed
        ? seed.blocks
        : state.customMethodCardFieldBlocksById?.[chipId];
      const blocks =
        Array.isArray(persisted) && persisted.length > 0
          ? structuredClone(persisted)
          : null;
      const kept =
        session === "editing" ? readKeptValue(ruleId, chipId) : undefined;
      setRemovedId(null);
      setInitialDraft({ details: initial, blocks });
      setDraftFieldBlocks(kept ? kept.blocks : blocks);
      setDraft(kept?.details ?? initial);
      setActiveModalChipId(chipId);
      setModalChipLabel(valueLabel);
      setModalSession(session);
      setCustomizedPending(false);
      markCreateFlowInteraction();
    },
    [
      getInitialTexts,
      markCreateFlowInteraction,
      ruleId,
      state.customMethodCardFieldBlocksById,
    ],
  );

  const handleDraftChange = useCallback(
    (next: CoreValueDetailEntry) => {
      markCreateFlowInteraction();
      setDraft(next);
    },
    [markCreateFlowInteraction],
  );

  const finalizeModalDismiss = useCallback(() => {
    if (activeModalChipId) forgetKeptValue(ruleId, activeModalChipId);
    typedNameRef.current = false;
    setInitialDraft(null);
    setActiveModalChipId(null);
    setModalSession(null);
    setDraftFieldBlocks(null);
  }, [activeModalChipId, ruleId]);

  const draftChanged =
    activeModalChipId != null &&
    initialDraft != null &&
    (customizedPending ||
      draft.meaning !== initialDraft.details.meaning ||
      draft.signals !== initialDraft.details.signals ||
      JSON.stringify(draftFieldBlocks) !== JSON.stringify(initialDraft.blocks));

  const confirmLeaveWithoutSaving = useCallback(async () => {
    if (!draftChanged) {
      return true;
    }
    const isPendingAdd = modalSession === "pending";
    return requestConfirm({
      title: cv.detailModal.discardTitle,
      description: isPendingAdd
        ? cv.detailModal.discardPendingDescription
        : cv.detailModal.discardEditsDescription,
      proceedText: cv.detailModal.discardProceed,
      cancelText: cv.detailModal.discardKeepEditing,
    });
  }, [cv.detailModal, draftChanged, modalSession, requestConfirm]);

  useBeforeUnloadGuard(draftChanged && !addCustomWizardOpen);

  const handleDuplicateCoreChip = useCallback(() => {
    if (!activeModalChipId) return;
    openModal(
      crypto.randomUUID(),
      "pending",
      duplicateMethodCardTitle(
        modalChipLabel,
        modalKebabMenu.duplicateTitleSuffix,
      ),
      {
        details: structuredClone(draft),
        blocks:
          draftFieldBlocks ??
          state.customMethodCardFieldBlocksById?.[activeModalChipId],
      },
    );
  }, [
    activeModalChipId,
    draft,
    draftFieldBlocks,
    modalChipLabel,
    modalKebabMenu.duplicateTitleSuffix,
    openModal,
    state.customMethodCardFieldBlocksById,
  ]);

  const handleDeselect = () => {
    if (!activeModalChipId) return;
    markCreateFlowInteraction();
    const { patch, removed } = deselectCoreValueInDraft(
      state,
      activeModalChipId,
      !presets.some((preset) => preset.id === activeModalChipId),
    );
    replaceState((prev) => ({ ...prev, ...patch }));
    setRemovedId(removed.id);
    finalizeModalDismiss();
    showRemoved({
      name: modalChipLabel,
      putBack: (now) => putBackCoreValueInDraft(now, removed),
      find: () => findChip(removed.id),
      onUndo: () => {
        if (draftChanged) {
          keepValue(ruleId, removed.id, {
            details: draft,
            blocks: draftFieldBlocks,
          });
        }
        // A search may hide the chip.
        if (!findChip(removed.id)) closeField();
      },
    });
  };

  const handleModalDismiss = useCallback(async () => {
    if (await confirmLeaveWithoutSaving()) finalizeModalDismiss();
  }, [confirmLeaveWithoutSaving, finalizeModalDismiss]);

  const handleModalConfirm = () => {
    if (!activeModalChipId) return;
    markCreateFlowInteraction();
    const blocks =
      draftFieldBlocks && draftFieldBlocks.length > 0
        ? draftFieldBlocks
        : state.customMethodCardFieldBlocksById?.[activeModalChipId];
    replaceState((prev) => {
      const patch = addCoreValueToDraft(prev, {
        id: activeModalChipId,
        label: modalChipLabel,
        details: draft,
      });
      if (!patch) return prev;
      return {
        ...prev,
        ...patch,
        ...(blocks && blocks.length > 0
          ? {
              customMethodCardFieldBlocksById: {
                ...(prev.customMethodCardFieldBlocksById ?? {}),
                [activeModalChipId]: overlayFacetPrefillValues(blocks, {
                  group: "coreValues",
                  draft,
                  headings: {
                    meaning: cv.detailModal.meaningLabel,
                    signals: cv.detailModal.signalsLabel,
                  },
                }),
              },
            }
          : {}),
      };
    });
    if (typedNameRef.current) {
      focusAfterRef.current = activeModalChipId;
      closeField();
    }
    finalizeModalDismiss();
  };

  const modalUsesWizardFieldBlocksBody = Boolean(
    activeModalChipId &&
      usesWizardFieldBlocksModalBody({
        valueId: activeModalChipId,
        fieldBlocksById: state.customMethodCardFieldBlocksById,
        draftFieldBlocks,
      }),
  );

  const handleCustomize = useCallback(() => {
    if (!activeModalChipId) return;
    markCreateFlowInteraction();
    setWizardInitialValues(
      buildMethodCardWizardInitialValues({
        cardId: activeModalChipId,
        fallbackTitle: modalChipLabel,
        fallbackDescription: draft.supportText?.trim() || "",
        meta: {},
        persistedBlocks: state.customMethodCardFieldBlocksById,
        draftFieldBlocks,
        facetPrefill: {
          group: "coreValues",
          draft,
          headings: {
            meaning: cv.detailModal.meaningLabel,
            signals: cv.detailModal.signalsLabel,
          },
        },
      }),
    );
    setWizardCustomizeChipId(activeModalChipId);
    setAddCustomWizardOpen(true);
  }, [
    activeModalChipId,
    cv.detailModal.meaningLabel,
    cv.detailModal.signalsLabel,
    draft,
    draftFieldBlocks,
    markCreateFlowInteraction,
    modalChipLabel,
    state.customMethodCardFieldBlocksById,
  ]);

  const handleCloseAddWizard = useCallback(() => {
    setAddCustomWizardOpen(false);
    setWizardCustomizeChipId(null);
    setWizardInitialValues(null);
  }, []);

  const handleFinalizeCustomCard = useCallback(
    ({
      title,
      description,
      fieldBlocks,
    }: {
      title: string;
      description: string;
      fieldBlocks: CustomMethodCardFieldBlock[];
    }) => {
      const trimmedTitle = title.trim();
      const trimmedDescription = description.trim();
      if (!trimmedTitle) return;
      markCreateFlowInteraction();

      const existingId = wizardCustomizeChipId;
      if (!existingId) return;

      const nextDetails = {
        ...coreValueDetailsFromWizardFieldBlocks(fieldBlocks, draft),
        ...(trimmedDescription.length > 0
          ? { supportText: trimmedDescription }
          : {}),
      };
      if (modalSession === "pending") {
        setCustomizedPending(true);
      } else {
        replaceState((prev) => ({
          ...prev,
          ...addCoreValueToDraft(prev, {
            id: existingId,
            label: trimmedTitle,
            details: nextDetails,
          }),
          customMethodCardFieldBlocksById: {
            ...(prev.customMethodCardFieldBlocksById ?? {}),
            [existingId]: structuredClone(fieldBlocks),
          },
        }));
        forgetKeptValue(ruleId, existingId);
        setInitialDraft({ details: nextDetails, blocks: fieldBlocks });
      }
      setModalChipLabel(trimmedTitle);
      setDraft(nextDetails);
      setDraftFieldBlocks(structuredClone(fieldBlocks));
      setAddCustomWizardOpen(false);
      setWizardCustomizeChipId(null);
      setWizardInitialValues(null);
    },
    [
      draft,
      markCreateFlowInteraction,
      modalSession,
      replaceState,
      ruleId,
      wizardCustomizeChipId,
    ],
  );

  const countPicked = (options: typeof coreValueOptions) =>
    options.filter((option) => option.state === "selected").length;
  const pickedCount = countPicked(shownOptions);
  // The sixth counts at once, or a quick press could open a seventh.
  const atSelectionLimit =
    countPicked(coreValueOptions) >= MAX_SELECTED_CORE_VALUES;
  const { isRestDim, isCountBright, onPressWhenFull } = useFullPicks(
    pickedCount >= MAX_SELECTED_CORE_VALUES,
    cv.tools.limitReached,
  );
  const visibleOptions =
    field === "search"
      ? matchCoreValues(shownOptions, fieldText)
      : shownOptions;
  const typedName = fieldText.trim().replace(/\s+/g, " ");
  const canAddTyped =
    field === "search" &&
    typedName !== "" &&
    !findCoreValueByName(shownOptions, typedName);

  const kebabMenuItems = useMemo(() => {
    if (!modalSession || !activeModalChipId) return [];
    return buildCustomRuleModalKebabMenu(modalKebabMenu, {
      showCustomize: true,
      onCustomize: handleCustomize,
      onDuplicate:
        (state.editingPublishedRuleId?.trim() ?? "") !== "" ||
        atSelectionLimit
          ? undefined
          : handleDuplicateCoreChip,
    });
  }, [
    activeModalChipId,
    atSelectionLimit,
    handleCustomize,
    handleDuplicateCoreChip,
    modalKebabMenu,
    modalSession,
    state.editingPublishedRuleId,
  ]);

  const openValue = (option: (typeof coreValueOptions)[number]) =>
    openModal(
      option.id,
      option.state === "selected" ? "editing" : "pending",
      option.label,
    );

  const openTypedName = () => {
    if (!typedName) return;
    const existing = findCoreValueByName(coreValueOptions, typedName);
    if (existing) openValue(existing);
    else openModal(crypto.randomUUID(), "pending", typedName);
    typedNameRef.current = true;
  };

  return (
    <>
    <CreateFlowTwoColumnSelectShell
      lgVerticalAlign="start"
      hasWideGap
      header={
        <CreateFlowHeaderLockup
          title={cv.header.title}
          justification="left"
          className="pt-0 pb-0"
        />
      }
    >
      <div
        ref={optionsRef}
        style={
          field
            ? ({ "--held-height": `${heldHeight}px` } as CSSProperties)
            : undefined
        }
        className="flex w-full min-w-0 flex-col gap-[var(--space-200)] max-lg:min-h-[var(--held-height,0px)] md:gap-[var(--space-300)]"
      >
        <CoreValuesTools
          copy={cv.tools}
          countText={cv.tools.selectionCount
            .replace("{count}", String(pickedCount))
            .replace("{max}", String(MAX_SELECTED_CORE_VALUES))}
          isCountBright={isCountBright}
          atLimit={isRestDim}
          field={field}
          text={fieldText}
          onTextChange={setFieldText}
          onOpen={(next) => {
            if (next === "write" && atSelectionLimit) {
              onPressWhenFull();
              return;
            }
            setHeldHeight(
              optionsRef.current?.getBoundingClientRect().height ?? 0,
            );
            setField(next);
          }}
          onClose={closeField}
          onWrite={openTypedName}
        />
        {field === "search" ? (
          <p
            role="status"
            className={
              visibleOptions.length > 0
                ? "sr-only"
                : "text-small-paragraph text-[color:var(--color-content-default-tertiary)]"
            }
          >
            {visibleOptions.length > 0
              ? cv.tools.found.replace("{count}", String(visibleOptions.length))
              : cv.tools.noMatch}
          </p>
        ) : null}
        <ul className="flex flex-wrap gap-x-[var(--space-200)] gap-y-[14px] md:gap-y-[var(--space-200)] [&_button]:scroll-mt-[var(--space-200)]">
          {visibleOptions.map((option) => {
            const picked = option.state === "selected";
            return (
              <li
                key={option.id}
                id={coreValueItemId(option.id)}
                className="flex max-w-full"
              >
                <Chip
                  label={option.label}
                  selected={picked}
                  disabled={!picked && isRestDim}
                  pressableWhenDisabled
                  // A value just taken out loses its fill at once.
                  className={
                    !picked && option.id === removedId ? "!transition-none" : ""
                  }
                  onClick={() =>
                    !picked && atSelectionLimit
                      ? onPressWhenFull()
                      : openValue(option)
                  }
                />
              </li>
            );
          })}
          {canAddTyped ? (
            <li className="flex max-w-full">
              <Button
                buttonType="outline"
                size="small"
                className="!outline-dashed enabled:text-[color:var(--color-content-default-brand-primary)] enabled:not-hover:outline-[var(--color-border-default-control)]"
                disabled={atSelectionLimit}
                onClick={openTypedName}
              >
                {cv.tools.add.replace("{name}", typedName)}
              </Button>
            </li>
          ) : null}
        </ul>
      </div>

      <ValueDialog
        isOpen={activeModalChipId !== null && !addCustomWizardOpen}
        valueLabel={modalChipLabel}
        session={modalSession === "editing" ? "editing" : "pending"}
        changed={draftChanged}
        draft={draft}
        onDraftChange={handleDraftChange}
        generateDraft={getPresetTexts(activeModalChipId)}
        libraryId={activeModalChipId}
        onClose={handleModalDismiss}
        onConfirm={handleModalConfirm}
        onDeselect={
          modalSession === "editing" ? handleDeselect : undefined
        }
        kebabTriggerAriaLabel={modalKebabMenu.triggerAriaLabel}
        kebabMenuAriaLabel={modalKebabMenu.menuAriaLabel}
        kebabMenuItems={
          kebabMenuItems.length > 0 ? kebabMenuItems : undefined
        }
        ariaLabel={modalChipLabel || "Core value details"}
      >
        {modalUsesWizardFieldBlocksBody && activeModalChipId ? (
          <CustomMethodCardModalBody
            cardId={activeModalChipId}
            blocksById={state.customMethodCardFieldBlocksById}
            blocksOverride={
              draftFieldBlocks !== null ? draftFieldBlocks : undefined
            }
            showPolicyContentLockupWhenNoBlocks={false}
            onFieldBlocksChange={
              draftFieldBlocks === null
                ? undefined
                : (next) => {
                    setDraftFieldBlocks(next);
                    setDraft(
                      coreValueDetailsFromWizardFieldBlocks(next, draft),
                    );
                  }
            }
          />
        ) : undefined}
      </ValueDialog>
    </CreateFlowTwoColumnSelectShell>
    <CustomMethodCardWizard
      isOpen={addCustomWizardOpen}
      onClose={handleCloseAddWizard}
      initialValues={wizardInitialValues}
      onFinalize={handleFinalizeCustomCard}
      onPersistCustomUploadFile={(file) =>
        uploadCreateFlowFile(file, "customMethodAttachment")
      }
    />
    {confirmDialog}
    {notice}
    </>
  );
}
