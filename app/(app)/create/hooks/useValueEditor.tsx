"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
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
import { MAIN_CONTENT_ID } from "../../../../lib/mainContent";
import CustomMethodCardModalBody from "../components/CustomMethodCardModalBody";
import CustomMethodCardWizard from "../components/CustomMethodCardWizard";
import type { CustomMethodCardWizardPayload } from "../components/CustomMethodCardWizard/CustomMethodCardWizard.types";
import { buildCustomRuleModalKebabMenu } from "../components/customRuleModalKebabMenu";
import { ValueDialog } from "../components/ValueDialog";
import { useCreateFlow } from "../context/CreateFlowContext";
import { useShownAccountId } from "../context/ShownAccountContext";
import type { CreateFlowState } from "../types";
import {
  clearOpenCardOf,
  forgetKeptValue,
  keepWaitingCardFor,
  keepValue,
  readKeptValue,
  readKeptValueNames,
  readOpenValue,
  writeOpenCard,
} from "../utils/openCardStorage";
import type { RemovedPick } from "./useRemovedNotice";

type Session = {
  id: string;
  /** The Rule holds it. Closing any other value writes nothing. */
  inRule: boolean;
  opened: CoreValueWords;
  words: CoreValueWords;
  /** Typed in Customize, and not saved or kept there yet. */
  customized: CoreValueWords | null;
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

function customizedWords(
  words: CoreValueWords,
  { title, description, fieldBlocks }: CustomMethodCardWizardPayload,
): CoreValueWords {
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
}

/** Words typed for a value that no list shows are found by its name. */
function keptValueId(
  state: CreateFlowState,
  { id, label }: OpenedValue,
): string {
  const isListed = (valueId: string) =>
    coreValuePresetFor(valueId).meaning !== "" ||
    (state.coreValuesChipsSnapshot ?? []).some((row) => row.id === valueId);
  if (isListed(id)) return id;
  const name = label.trim().toLowerCase();
  return (
    readKeptValueNames(state.editingPublishedRuleId).find(
      (kept) => !isListed(kept.id) && kept.label.trim().toLowerCase() === name,
    )?.id ?? id
  );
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
 * @param place - Names the screen, so a reload opens the value there again.
 * @param showRemoved - From the screen's `useRemovedNotice`.
 * @param findValue - The value's button on this screen.
 * @param onStays - Runs once a value has been added, saved or kept.
 * @param onDeselect - Runs once a value has been taken out.
 * @param onUndo - Runs just before a deselected value goes back.
 */
export function useValueEditor({
  place = "core-values",
  showRemoved,
  findValue,
  onStays,
  onDeselect,
  onUndo,
}: {
  place?: string;
  showRemoved: (_pick: RemovedPick) => void;
  findValue: (_id: string, _name: string) => HTMLElement | null | undefined;
  onStays?: (_id: string) => void;
  onDeselect?: (_id: string) => void;
  onUndo?: (_id: string) => void;
}): {
  openValue: (_value: OpenedValue) => void;
  isOpen: boolean;
  /** False while the browser refuses to store the open words. A reload loses them. */
  areWordsStored: boolean;
  /** Render once, at the end of the screen. */
  dialogs: ReactNode;
} {
  const customRule = useMessages().create.customRule;
  const { meaningLabel, signalsLabel } = customRule.coreValues.detailModal;
  const { modalKebabMenu } = customRule;
  const { state, replaceState, markCreateFlowInteraction, draftRead } =
    useCreateFlow();
  const userId = useShownAccountId();
  const [session, setSession] = useState<Session | null>(null);
  const [isCustomizing, setIsCustomizing] = useState(false);
  const [areWordsStored, setAreWordsStored] = useState(true);
  const sessionRef = useRef<Session | null>(null);
  const reopenedRef = useRef<OpenedValue | null>(null);
  const ruleId = state.editingPublishedRuleId;
  const changed = session ? hasChanged(session.opened, session.words) : false;

  useBeforeUnloadGuard(changed && !isCustomizing);

  useLayoutEffect(() => {
    sessionRef.current = session;
  }, [session]);

  const update = useCallback(
    (next: Session) => {
      const { id, opened, words, customized } = next;
      if (customized || hasChanged(opened, words)) {
        const value = { id, opened, words, customized };
        setAreWordsStored(writeOpenCard({ place, ruleId, value }));
      } else {
        clearOpenCardOf({ place, ruleId, value: { id } });
        forgetKeptValue(ruleId, id);
        setAreWordsStored(true);
      }
      setSession(next);
    },
    [place, ruleId],
  );

  const openValue = (value: OpenedValue) => {
    markCreateFlowInteraction();
    const id = keptValueId(state, value);
    const opened = savedWords(state, value);
    keepWaitingCardFor({ place, ruleId, value: { id } });
    const kept = readKeptValue(ruleId, id);
    const shown = { id, inRule: value.inRule, opened, customized: null };
    if (kept) {
      const label = kept.label ?? value.label;
      update({ ...shown, words: { ...kept, label } });
    } else {
      setSession({ ...shown, words: opened });
    }
  };

  const pickedIds = state.selectedCoreValueIds;
  // Saved into a draft that is not read yet, the value would be lost.
  useEffect(() => {
    if (!draftRead || sessionRef.current) return;
    const stored = readOpenValue(place, ruleId);
    if (!stored) return;
    const inRule = pickedIds?.includes(stored.id) ?? false;
    reopenedRef.current = {
      id: stored.id,
      inRule,
      label: stored.opened.label,
    };
    // eslint-disable-next-line react-hooks/set-state-in-effect -- what was open before a reload
    setSession({ ...stored, inRule });
    setIsCustomizing(stored.customized !== null);
  }, [draftRead, pickedIds, place, ruleId]);

  // A value that a reload opened again has no button to give the focus back
  // to, and with the focus on nothing Safari's Tab key stays stuck.
  useEffect(() => {
    const reopened = reopenedRef.current;
    if (session || !reopened) return;
    reopenedRef.current = null;
    if (document.activeElement !== document.body) return;
    (
      findValue(reopened.id, reopened.label) ??
      document.getElementById(MAIN_CONTENT_ID)
    )?.focus({ preventScroll: true });
  }, [findValue, session]);

  const onCustomizeChange = useCallback(
    (payload: CustomMethodCardWizardPayload | null) => {
      const current = sessionRef.current;
      if (!current || (!payload && !current.customized)) return;
      if (payload) markCreateFlowInteraction();
      update({
        ...current,
        customized: payload && customizedWords(current.words, payload),
      });
    },
    [markCreateFlowInteraction, update],
  );

  const isOpen = session !== null;
  if (!session) return { openValue, isOpen, areWordsStored, dialogs: null };

  const { id, inRule, opened, words, customized } = session;

  const changeWords = (typed: Partial<CoreValueWords>) => {
    markCreateFlowInteraction();
    update({ ...session, words: { ...words, ...typed } });
  };

  const close = () => {
    clearOpenCardOf({ place, ruleId, value: { id } });
    setAreWordsStored(true);
    setSession(null);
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
      // Six can be picked in another tab meanwhile. The words stay then.
      ...(addCoreValueToDraft(prev, id, forStorage(now)) ??
        keepCoreValueInDraft(prev, id, forStorage(now))),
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
      forgetKeptValue(ruleId, id);
    }
  };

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
    clearOpenCardOf({ place, ruleId, value: { id } });
    setAreWordsStored(true);
    setSession({
      id: crypto.randomUUID(),
      inRule: false,
      opened: copy,
      words: copy,
      customized: null,
    });
  };

  const canCopy =
    !ruleId?.trim() &&
    (state.selectedCoreValueIds ?? []).length < MAX_SELECTED_CORE_VALUES;

  const wizardValues = (now: CoreValueWords) =>
    buildMethodCardWizardInitialValues({
      cardId: id,
      fallbackTitle: now.label,
      fallbackDescription: now.details.supportText?.trim() ?? "",
      meta: {},
      persistedBlocks: undefined,
      draftFieldBlocks: now.blocks,
      facetPrefill: prefillFor(now.details),
    });

  const libraryId = libraryValueId(id, words.label);

  return {
    openValue,
    isOpen,
    areWordsStored,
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
          initialValues={wizardValues(words)}
          changedValues={customized && wizardValues(customized)}
          onChange={onCustomizeChange}
          onKeep={(payload) => {
            markCreateFlowInteraction();
            update({
              ...session,
              words: customizedWords(words, payload),
              customized: null,
            });
          }}
          onFinalize={(payload) => {
            markCreateFlowInteraction();
            const now = customizedWords(words, payload);
            if (inRule) save(now);
            update({
              ...session,
              words: now,
              customized: null,
              ...(inRule && { opened: now }),
            });
          }}
          onPersistCustomUploadFile={(file) =>
            uploadCreateFlowFile(file, "customMethodAttachment", userId)
          }
        />
      </>
    ),
  };
}
