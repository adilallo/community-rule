"use client";

/**
 * Figma: Overlay / Modal / Card (24973:1852) with Has Text off and Has Steps
 * on. A value opens a card of meaning + signals rows; each row opens that
 * field's Step Modal (23746:49780) with Generate draft on an empty field.
 */

import {
  memo,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import Button from "../../../components/buttons/Button";
import HelpTip from "../../../components/controls/HelpTip";
import Create from "../../../components/modals/Create";
import { useMessages } from "../../../contexts/MessagesContext";
import { useAskBeforeClosing } from "../../../hooks/useAskBeforeClosing";
import type { ModalHeaderMenuItem } from "../../../components/modals/ModalHeader/ModalHeader.types";
import { isEarlierValueText } from "../../../../lib/create/earlierLibraryWords";
import type { CoreValueDetailEntry } from "../types";
import ModalTextAreaField from "./ModalTextAreaField";
import { ValueDialogStepCard } from "./ValueDialogStepCard";
import { useCreateFlowDialogHistory } from "../hooks/useCreateFlowDialogHistory";
import { useListPlace } from "../hooks/useListPlace";

export type ValueDialogSession = "pending" | "editing";
export type ValueDialogStep = "meaning" | "signals";

export type ValueDialogProps = {
  isOpen: boolean;
  valueLabel: string;
  session: ValueDialogSession | null;
  draft: CoreValueDetailEntry;
  onDraftChange: (_next: CoreValueDetailEntry) => void;
  generateDraft?: CoreValueDetailEntry;
  /** Tells words Generate draft inserted before the library changed them. */
  libraryId?: string | null;
  onClose: () => void;
  onConfirm: () => void;
  onDeselect?: () => void;
  /** The draft differs from what is saved. Turns Cancel into Save. */
  changed?: boolean;
  kebabTriggerAriaLabel?: string;
  kebabMenuAriaLabel?: string;
  kebabMenuItems?: ModalHeaderMenuItem[];
  ariaLabel?: string;
  /** Customized field-blocks body. Replaces the meaning/signals step cards. */
  children?: ReactNode;
};

function ValueDialogComponent({
  isOpen,
  valueLabel,
  session,
  draft,
  onDraftChange,
  generateDraft,
  libraryId = null,
  onClose,
  onConfirm,
  onDeselect,
  changed = false,
  kebabTriggerAriaLabel,
  kebabMenuAriaLabel,
  kebabMenuItems,
  ariaLabel,
  children,
}: ValueDialogProps) {
  const m = useMessages();
  const t = m.create.customRule.coreValues.detailModal;
  const draftField = m.create.draftField;
  const partHelp = m.create.customRule.partHelp.coreValues;
  const [activeStep, setActiveStep] = useState<ValueDialogStep | null>(null);
  /** The words as they were when the step opened. Discard puts them back. */
  const [stepStart, setStepStart] = useState("");
  const rowId = useId();
  const bodyRef = useRef<HTMLDivElement>(null);
  const listPlace = useListPlace(bodyRef);
  const shownStepRef = useRef<ValueDialogStep | null>(null);
  const onStep = activeStep != null;
  const stepChanged = activeStep != null && draft[activeStep] !== stepStart;

  useEffect(() => {
    if (!isOpen) setActiveStep(null);
  }, [isOpen]);

  useLayoutEffect(() => {
    const left = shownStepRef.current;
    shownStepRef.current = activeStep;
    if (!isOpen || left === activeStep) return;
    if (activeStep) listPlace.startAtTop();
    else listPlace.goBackTo(document.getElementById(`${rowId}-${left}`));
  }, [activeStep, isOpen, listPlace, rowId]);

  const openStep = (step: ValueDialogStep) => {
    listPlace.keep(`${rowId}-${step}`);
    setStepStart(draft[step]);
    setActiveStep(step);
  };

  const returnToList = useCallback(() => setActiveStep(null), []);

  const dropStep = useCallback(() => {
    if (activeStep != null && stepChanged) {
      onDraftChange({ ...draft, [activeStep]: stepStart });
    }
    returnToList();
  }, [activeStep, draft, onDraftChange, returnToList, stepChanged, stepStart]);

  const { requestClose: requestStepClose, confirmDialog } = useAskBeforeClosing(
    stepChanged,
    dropStep,
    {
      title: t.discardTitle,
      description: t.discardEditsDescription,
      proceedText: t.discardProceed,
      cancelText: t.discardKeepEditing,
    },
  );

  const handleRequestClose = onStep ? requestStepClose : onClose;

  useCreateFlowDialogHistory(isOpen, handleRequestClose);

  const meaningDone = draft.meaning.trim().length > 0;
  const signalsDone = draft.signals.trim().length > 0;
  const useCustomBody = Boolean(children);
  const showSteps = !useCustomBody && activeStep == null;
  const editing = session === "editing";
  // Nothing to cancel yet: closing leaves the value out of the Rule.
  const addOnly = !editing && !onStep;
  const primaryLabel = editing || onStep ? t.save : t.addToRule;

  const stepTitle =
    activeStep === "meaning"
      ? t.meaningStepTitle.replace("{value}", valueLabel)
      : activeStep === "signals"
        ? t.signalsLabel
        : valueLabel;
  const stepDescription =
    activeStep === "meaning"
      ? t.meaningDescription
      : activeStep === "signals"
        ? t.signalsStepDescription.replace("{value}", valueLabel)
        : undefined;

  return (
    <>
      <Create
        isOpen={isOpen}
        onClose={onClose}
        onHeaderBack={onStep ? requestStepClose : undefined}
        backAriaLabel={t.backToValue.replace("{value}", valueLabel)}
        title={stepTitle}
        description={
          activeStep != null ? (
            <HelpTip
              name={activeStep === "meaning" ? t.meaningLabel : t.signalsLabel}
              tip={partHelp[activeStep]}
              className="block measure-medium"
            >
              {stepDescription}
            </HelpTip>
          ) : undefined
        }
        showBackButton={false}
        changed={addOnly ? undefined : onStep ? stepChanged : changed}
        startContent={
          editing && !onStep ? (
            <Button buttonType="ghost" size="medium" onClick={onDeselect}>
              {t.deselect}
            </Button>
          ) : undefined
        }
        onCancel={handleRequestClose}
        onNext={onStep ? returnToList : onConfirm}
        cancelButtonText={t.cancel}
        nextButtonText={primaryLabel}
        stepper={false}
        kebabTriggerAriaLabel={kebabTriggerAriaLabel}
        kebabMenuAriaLabel={kebabMenuAriaLabel}
        kebabMenuItems={
          activeStep == null && kebabMenuItems && kebabMenuItems.length > 0
            ? kebabMenuItems
            : undefined
        }
        ariaLabel={ariaLabel || valueLabel}
      >
        <div ref={bodyRef} className="contents">
          {useCustomBody ? (
            children
          ) : showSteps ? (
            <div className="flex w-full flex-col gap-[8px]">
              <ValueDialogStepCard
                id={`${rowId}-meaning`}
                title={t.meaningLabel}
                description={meaningDone ? draft.meaning : t.meaningDescription}
                done={meaningDone}
                onClick={() => openStep("meaning")}
              />
              <ValueDialogStepCard
                id={`${rowId}-signals`}
                title={t.signalsLabel}
                description={signalsDone ? draft.signals : t.signalsDescription}
                done={signalsDone}
                onClick={() => openStep("signals")}
              />
            </div>
          ) : activeStep === "meaning" ? (
            <ModalTextAreaField
              hideLabel
              label={t.meaningLabel}
              value={draft.meaning}
              onChange={(meaning) => onDraftChange({ ...draft, meaning })}
              placeholder={t.placeholder}
              generateDraftText={generateDraft?.meaning}
              isEarlierDraftText={(words) =>
                isEarlierValueText(libraryId, "meaning", words)
              }
              generateDraftLabel={draftField.generateDraft}
              generateDraftHint={t.generateDraftHint}
              filledHint={draftField.communityWords}
              draftedHint={draftField.firstDraft}
              showCount={false}
              autoFocus
            />
          ) : (
            <ModalTextAreaField
              hideLabel
              label={t.signalsLabel}
              value={draft.signals}
              onChange={(signals) => onDraftChange({ ...draft, signals })}
              placeholder={t.placeholder}
              generateDraftText={generateDraft?.signals}
              isEarlierDraftText={(words) =>
                isEarlierValueText(libraryId, "signals", words)
              }
              generateDraftLabel={draftField.generateDraft}
              generateDraftHint={t.generateDraftHint}
              filledHint={draftField.communityWords}
              draftedHint={draftField.firstDraft}
              showCount={false}
              autoFocus
            />
          )}
        </div>
      </Create>
      {confirmDialog}
    </>
  );
}

ValueDialogComponent.displayName = "ValueDialog";

export const ValueDialog = memo(ValueDialogComponent);
