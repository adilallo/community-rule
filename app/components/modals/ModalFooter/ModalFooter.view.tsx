"use client";

import Button from "../../buttons/Button";
import Stepper from "../../progress/Stepper";
import type { ModalFooterProps } from "./ModalFooter.types";

// The shared off label is too dark to read on a dialog's black surface.
const OFF_LABEL =
  "disabled:text-[var(--color-content-default-tertiary)]!";

export function ModalFooterView({
  showBackButton = false,
  showNextButton = false,
  showCancelButton = false,
  showRemoveButton = false,
  onBack,
  onNext,
  onCancel,
  onRemove,
  backButtonText,
  cancelButtonText,
  nextButtonText,
  removeButtonText,
  nextButtonDisabled = false,
  cancelButtonDisabled = false,
  nextButtonForm,
  nextButtonAutoFocus = false,
  danger = false,
  currentStep,
  totalSteps,
  stepper: stepperProp,
  startContent,
  footerContent,
}: ModalFooterProps) {
  const shouldShowStepper =
    stepperProp !== undefined
      ? stepperProp
      : currentStep !== undefined && totalSteps !== undefined;
  const showStartBack = showBackButton && !showRemoveButton;

  return (
    <div
      className="shrink-0 rounded-b-[inherit] border-t border-transparent bg-[var(--color-surface-default-primary)] px-5 pt-[19px] pb-5 peer-data-more/body:border-[var(--color-border-default-secondary)] md:px-6 md:pb-6"
      data-figma-node="22078:587758"
    >
      <div className="relative flex flex-wrap items-center gap-2">
        {startContent}
        {showRemoveButton ? (
          <Button buttonType="outline" danger size="medium" onClick={onRemove}>
            {removeButtonText}
          </Button>
        ) : null}

        {showStartBack ? (
          <Button buttonType="outline" size="medium" onClick={onBack}>
            {backButtonText}
          </Button>
        ) : null}

        {shouldShowStepper && currentStep && totalSteps ? (
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
            <Stepper active={currentStep} totalSteps={totalSteps} />
          </div>
        ) : null}

        <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
          {footerContent}
          {showCancelButton ? (
            <Button
              buttonType="outline"
              size="medium"
              onClick={onCancel}
              disabled={cancelButtonDisabled}
              className={OFF_LABEL}
            >
              {cancelButtonText}
            </Button>
          ) : null}
          {showNextButton ? (
            <Button
              type={nextButtonForm ? "submit" : "button"}
              form={nextButtonForm}
              buttonType={danger ? "outline" : "filled"}
              danger={danger}
              size="medium"
              onClick={nextButtonForm ? undefined : onNext}
              disabled={nextButtonDisabled}
              autoFocus={nextButtonAutoFocus}
              className={OFF_LABEL}
            >
              {nextButtonText}
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
