"use client";

import Button from "../../buttons/Button";
import Stepper from "../../progress/Stepper";
import type { ModalFooterProps } from "./ModalFooter.types";

export function ModalFooterView({
  size = "medium",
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
  currentStep,
  totalSteps,
  stepper: stepperProp,
  footerContent,
  className = "",
}: ModalFooterProps) {
  const shouldShowStepper =
    stepperProp !== undefined
      ? stepperProp
      : currentStep !== undefined && totalSteps !== undefined;
  const showStartBack = showBackButton && !showRemoveButton;
  const showTrailing = showCancelButton || showNextButton;

  return (
    <div
      className={`relative flex shrink-0 flex-wrap items-center gap-2 rounded-b-[inherit] bg-[var(--color-surface-default-primary)] ${
        size === "small"
          ? "border-t border-solid border-[var(--color-border-default-secondary)] px-5 py-4 md:px-6"
          : "min-h-16 px-5 py-[13px] md:px-3"
      } ${className}`}
      data-figma-node="22078:587758"
    >
      {showRemoveButton ? (
        <Button buttonType="outline" danger size={size} onClick={onRemove}>
          {removeButtonText}
        </Button>
      ) : null}

      {showStartBack ? (
        <Button buttonType="outline" size={size} onClick={onBack}>
          {backButtonText}
        </Button>
      ) : null}

      {shouldShowStepper && currentStep && totalSteps ? (
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
          <Stepper active={currentStep} totalSteps={totalSteps} />
        </div>
      ) : null}

      {showTrailing ? (
        <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
          {showCancelButton ? (
            <Button buttonType="outline" size={size} onClick={onCancel}>
              {cancelButtonText}
            </Button>
          ) : null}
          {showNextButton ? (
            <Button size={size} onClick={onNext} disabled={nextButtonDisabled}>
              {nextButtonText}
            </Button>
          ) : null}
        </div>
      ) : null}

      {footerContent}
    </div>
  );
}
