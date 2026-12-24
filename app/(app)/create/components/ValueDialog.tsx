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
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import Create from "../../../components/modals/Create";
import { useMessages } from "../../../contexts/MessagesContext";
import { useAskBeforeClosing } from "../../../hooks/useAskBeforeClosing";
import type { ModalHeaderMenuItem } from "../../../components/modals/ModalHeader/ModalHeader.types";
import type { CoreValueDetailEntry } from "../types";
import ModalTextAreaField from "./ModalTextAreaField";
import { ValueDialogStepCard } from "./ValueDialogStepCard";
import { useCreateFlowDialogHistory } from "../hooks/useCreateFlowDialogHistory";

export type ValueDialogSession = "pending" | "editing";
export type ValueDialogStep = "meaning" | "signals";

export type ValueDialogProps = {
  isOpen: boolean;
  valueLabel: string;
  session: ValueDialogSession | null;
  draft: CoreValueDetailEntry;
  onDraftChange: (_next: CoreValueDetailEntry) => void;
  generateDraft?: CoreValueDetailEntry;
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
  const [activeStep, setActiveStep] = useState<ValueDialogStep | null>(null);
  /** The words as they were when the step opened. Discard puts them back. */
  const [stepStart, setStepStart] = useState("");
  const rowRefs = useRef<Record<ValueDialogStep, HTMLButtonElement | null>>({
    meaning: null,
    signals: null,
  });
  const leftStepRef = useRef<ValueDialogStep | null>(null);
  const stepChanged = activeStep != null && draft[activeStep] !== stepStart;

  useEffect(() => {
    if (!isOpen) {
      setActiveStep(null);
      leftStepRef.current = null;
    }
  }, [isOpen]);

  useLayoutEffect(() => {
    if (activeStep != null || leftStepRef.current == null) return;
    rowRefs.current[leftStepRef.current]?.focus();
    leftStepRef.current = null;
  }, [activeStep]);

  const openStep = (step: ValueDialogStep) => {
    setStepStart(draft[step]);
    setActiveStep(step);
  };

  const returnToList = useCallback(() => {
    leftStepRef.current = activeStep;
    setActiveStep(null);
  }, [activeStep]);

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

  const handleRequestClose = activeStep != null ? requestStepClose : onClose;

  useCreateFlowDialogHistory(isOpen, handleRequestClose);

  const meaningDone = draft.meaning.trim().length > 0;
  const signalsDone = draft.signals.trim().length > 0;
  const useCustomBody = Boolean(children);
  const showSteps = !useCustomBody && activeStep == null;
  const editing = session === "editing";
  const onStep = activeStep != null;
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
        onClose={handleRequestClose}
        title={stepTitle}
        description={activeStep != null ? stepDescription : undefined}
        showBackButton={false}
        changed={addOnly ? undefined : onStep ? stepChanged : changed}
        showRemoveButton={editing && activeStep == null}
        onCancel={handleRequestClose}
        onNext={onStep ? returnToList : onConfirm}
        onRemove={onDeselect}
        cancelButtonText={t.cancel}
        nextButtonText={primaryLabel}
        removeButtonText={t.deselect}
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
        {useCustomBody ? (
          children
        ) : showSteps ? (
          <div className="flex w-full flex-col gap-[8px]">
            <ValueDialogStepCard
              buttonRef={(row) => {
                rowRefs.current.meaning = row;
              }}
              title={t.meaningLabel}
              description={
                meaningDone ? draft.meaning : t.meaningDescription
              }
              done={meaningDone}
              onClick={() => openStep("meaning")}
            />
            <ValueDialogStepCard
              buttonRef={(row) => {
                rowRefs.current.signals = row;
              }}
              title={t.signalsLabel}
              description={
                signalsDone
                  ? draft.signals
                  : meaningDone
                    ? t.noSignalsFlag
                    : t.signalsDescription
              }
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
            generateDraftLabel={draftField.generateDraft}
            generateDraftHint={t.generateDraftHint}
            filledHint={t.filledHint}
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
            generateDraftLabel={draftField.generateDraft}
            generateDraftHint={t.generateDraftHint}
            filledHint={t.filledHint}
            autoFocus
          />
        )}
      </Create>
      {confirmDialog}
    </>
  );
}

ValueDialogComponent.displayName = "ValueDialog";

export const ValueDialog = memo(ValueDialogComponent);
