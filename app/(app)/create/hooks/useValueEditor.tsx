"use client";

import { useState, type ReactNode } from "react";
import { useMessages } from "../../../contexts/MessagesContext";
import { useBeforeUnloadGuard } from "../../../hooks/useBeforeUnloadGuard";
import {
  addCoreValueToDraft,
  deselectCoreValueInDraft,
  keepCoreValueInDraft,
  MAX_SELECTED_CORE_VALUES,
  putBackCoreValueInDraft,
  type CoreValueWords,
} from "../../../../lib/create/coreValueChipFacet";
import { duplicateMethodCardTitle } from "../../../../lib/create/duplicateMethodCardModalDraft";
import {
  coreValuePresetFor,
  resolveCoreValueChipIdFromLabel,
} from "../../../../lib/create/finalReviewChipPresets";
import {
  buildMethodCardWizardInitialValues,
  coreValueDetailsFromWizardFieldBlocks,
  overlayFacetPrefillValues,
  type MethodCardWizardFacetPrefill,
} from "../../../../lib/create/methodCardWizardPrefill";
import { uploadCreateFlowFile } from "../../../../lib/create/uploadToServer";
import CustomMethodCardModalBody from "../components/CustomMethodCardModalBody";
import CustomMethodCardWizard from "../components/CustomMethodCardWizard";
import type { CustomMethodCardWizardPayload } from "../components/CustomMethodCardWizard/CustomMethodCardWizard.types";
import { buildCustomRuleModalKebabMenu } from "../components/customRuleModalKebabMenu";
import { ValueDialog } from "../components/ValueDialog";
import { useCreateFlow } from "../context/CreateFlowContext";
import { useShownAccountId } from "../context/ShownAccountContext";
import type { CreateFlowState } from "../types";
import {
  forgetKeptValue,
  keepValue,
  readKeptValue,
} from "../utils/openCardStorage";
import type { RemovedPick } from "./useRemovedNotice";

type Session = {
  id: string;
  /** The Rule holds it. Closing any other value writes nothing. */
  inRule: boolean;
  opened: CoreValueWords;
  words: CoreValueWords;
};

type OpenedValue = Pick<Session, "id" | "inRule"> & { label: string };

function savedWords(
  state: CreateFlowState,
  { id, label }: OpenedValue,
): CoreValueWords {
  const details = state.coreValueDetailsByChipId?.[id];
  const blocks = state.customMethodCardFieldBlocksById?.[id];
  return {
    label,
    details: {
      meaning: details?.meaning ?? "",
      signals: details?.signals ?? "",
      ...(details?.supportText && { supportText: details.supportText }),
    },
    blocks: blocks?.length ? structuredClone(blocks) : null,
  };
}

function hasChanged(opened: CoreValueWords, words: CoreValueWords): boolean {
  const [before, now] = [opened, words].map(({ label, details, blocks }) =>
    JSON.stringify([
      label,
      details.meaning,
      details.signals,
      details.supportText ?? "",
      blocks,
    ]),
  );
  return before !== now;
}

/** The library's value it is, or was copied from under the same name. */
function libraryValueId(id: string, label: string): string | null {
  return coreValuePresetFor(id).meaning
    ? id
    : resolveCoreValueChipIdFromLabel(label);
}

/**
 * Opens a value from the values step or from final review, with Customize and
 * Make a copy. Cards of the other sections open with
 * {@link useMethodCardEditor}.
 *
 * @param showRemoved - From the screen's `useRemovedNotice`.
 * @param findValue - The value's button on this screen.
 * @param onStays - Runs once a value has been added, saved or kept.
 * @param onDeselect - Runs once a value has been taken out.
 * @param onUndo - Runs just before a deselected value goes back.
 */
export function useValueEditor({
  showRemoved,
  findValue,
  onStays,
  onDeselect,
  onUndo,
}: {
  showRemoved: (_pick: RemovedPick) => void;
  findValue: (_id: string, _name: string) => HTMLElement | null | undefined;
  onStays?: (_id: string) => void;
  onDeselect?: (_id: string) => void;
  onUndo?: (_id: string) => void;
}): {
  openValue: (_value: OpenedValue) => void;
  isOpen: boolean;
  /** Render once, at the end of the screen. */
  dialogs: ReactNode;
} {
  const customRule = useMessages().create.customRule;
  const { meaningLabel, signalsLabel } = customRule.coreValues.detailModal;
  const { modalKebabMenu } = customRule;
  const { state, replaceState, markCreateFlowInteraction } = useCreateFlow();
  const userId = useShownAccountId();
  const [session, setSession] = useState<Session | null>(null);
  const [isCustomizing, setIsCustomizing] = useState(false);
  const ruleId = state.editingPublishedRuleId;
  const changed = session ? hasChanged(session.opened, session.words) : false;

  useBeforeUnloadGuard(changed && !isCustomizing);

  const openValue = (value: OpenedValue) => {
    markCreateFlowInteraction();
    const opened = savedWords(state, value);
    const kept = value.inRule ? readKeptValue(ruleId, value.id) : undefined;
    setSession({
      id: value.id,
      inRule: value.inRule,
      opened,
      words: kept ? { ...kept, label: kept.label ?? value.label } : opened,
    });
  };

  const isOpen = session !== null;
  if (!session) return { openValue, isOpen, dialogs: null };

  const { id, inRule, opened, words } = session;

  const changeWords = (change: Partial<CoreValueWords>) => {
    markCreateFlowInteraction();
    setSession(
      (current) =>
        current && { ...current, words: { ...current.words, ...change } },
    );
  };

  const prefillFor = (
    details: CoreValueWords["details"],
  ): MethodCardWizardFacetPrefill => ({
    group: "coreValues",
    draft: details,
    headings: { meaning: meaningLabel, signals: signalsLabel },
  });

  const forStorage = (now: CoreValueWords): CoreValueWords => ({
    ...now,
    blocks:
      now.blocks &&
      overlayFacetPrefillValues(now.blocks, prefillFor(now.details)),
  });

  const save = (now: CoreValueWords) => {
    replaceState((prev) => ({
      ...prev,
      ...addCoreValueToDraft(prev, id, forStorage(now)),
    }));
    forgetKeptValue(ruleId, id);
  };

  const keep = () => {
    if (inRule) {
      keepValue(ruleId, id, words);
    } else {
      replaceState((prev) => ({
        ...prev,
        ...keepCoreValueInDraft(prev, id, forStorage(words)),
      }));
    }
  };

  const close = () => setSession(null);

  const deselect = () => {
    markCreateFlowInteraction();
    const { patch, removed } = deselectCoreValueInDraft(
      state,
      id,
      !coreValuePresetFor(id).meaning,
    );
    replaceState((prev) => ({ ...prev, ...patch }));
    forgetKeptValue(ruleId, id);
    close();
    onDeselect?.(id);
    showRemoved({
      name: opened.label,
      putBack: (now) => putBackCoreValueInDraft(now, removed),
      find: () => findValue(id, opened.label),
      onUndo: () => {
        if (changed) keepValue(ruleId, id, words);
        onUndo?.(id);
      },
    });
  };

  const makeCopy = () => {
    markCreateFlowInteraction();
    if (changed) keep();
    const copy: CoreValueWords = {
      ...structuredClone(words),
      label: duplicateMethodCardTitle(
        words.label,
        modalKebabMenu.duplicateTitleSuffix,
      ),
    };
    setSession({
      id: crypto.randomUUID(),
      inRule: false,
      opened: copy,
      words: copy,
    });
  };

  const canCopy =
    !ruleId?.trim() &&
    (state.selectedCoreValueIds ?? []).length < MAX_SELECTED_CORE_VALUES;

  const customizedWords = ({
    title,
    description,
    fieldBlocks,
  }: CustomMethodCardWizardPayload): CoreValueWords => {
    const { meaning, signals } = coreValueDetailsFromWizardFieldBlocks(
      fieldBlocks,
      words.details,
    );
    return {
      label: title,
      details: {
        meaning,
        signals,
        ...(description && { supportText: description }),
      },
      blocks: fieldBlocks,
    };
  };

  const libraryId = libraryValueId(id, words.label);

  return {
    openValue,
    isOpen,
    dialogs: (
      <>
        <ValueDialog
          isOpen={!isCustomizing}
          valueLabel={words.label}
          session={inRule ? "editing" : "pending"}
          changed={changed}
          draft={words.details}
          onDraftChange={(details) => changeWords({ details })}
          generateDraft={libraryId ? coreValuePresetFor(libraryId) : undefined}
          libraryId={libraryId}
          onClose={() => {
            forgetKeptValue(ruleId, id);
            close();
          }}
          onKeep={() => {
            markCreateFlowInteraction();
            keep();
            close();
            onStays?.(id);
          }}
          onConfirm={() => {
            markCreateFlowInteraction();
            save(words);
            close();
            onStays?.(id);
          }}
          onDeselect={deselect}
          kebabTriggerAriaLabel={modalKebabMenu.triggerAriaLabel}
          kebabMenuAriaLabel={modalKebabMenu.menuAriaLabel}
          kebabMenuItems={buildCustomRuleModalKebabMenu(modalKebabMenu, {
            showCustomize: true,
            onCustomize: () => {
              markCreateFlowInteraction();
              setIsCustomizing(true);
            },
            onDuplicate: canCopy ? makeCopy : undefined,
          })}
        >
          {words.blocks?.length ? (
            <CustomMethodCardModalBody
              cardId={id}
              blocksById={undefined}
              blocksOverride={words.blocks}
              showPolicyContentLockupWhenNoBlocks={false}
              onFieldBlocksChange={(blocks) =>
                changeWords({
                  blocks,
                  details: coreValueDetailsFromWizardFieldBlocks(
                    blocks,
                    words.details,
                  ),
                })
              }
            />
          ) : undefined}
        </ValueDialog>
        <CustomMethodCardWizard
          isOpen={isCustomizing}
          onClose={() => setIsCustomizing(false)}
          initialValues={buildMethodCardWizardInitialValues({
            cardId: id,
            fallbackTitle: words.label,
            fallbackDescription: words.details.supportText?.trim() ?? "",
            meta: {},
            persistedBlocks: undefined,
            draftFieldBlocks: words.blocks,
            facetPrefill: prefillFor(words.details),
          })}
          onKeep={(payload) => changeWords(customizedWords(payload))}
          onFinalize={(payload) => {
            const customized = customizedWords(payload);
            changeWords(customized);
            if (!inRule) return;
            save(customized);
            setSession(
              (current) => current && { ...current, opened: customized },
            );
          }}
          onPersistCustomUploadFile={(file) =>
            uploadCreateFlowFile(file, "customMethodAttachment", userId)
          }
        />
      </>
    ),
  };
}
