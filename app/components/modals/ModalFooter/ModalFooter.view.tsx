"use client";

import Button from "../../buttons/Button";
import Stepper from "../../progress/Stepper";
import type { ModalFooterViewProps } from "./ModalFooter.types";

// The shared off label is too dark to read on a dialog's black surface.
const OFF_LABEL = "disabled:text-[var(--color-content-default-tertiary)]!";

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
  changed,
  changedMessage,
  nextButtonDisabled = false,
  nextButtonLoading = false,
  nextButtonLoadingText,
  cancelButtonDisabled = false,
  cancelButtonLoading = false,
  cancelButtonLoadingText,
  nextButtonForm,
  nextButtonAutoFocus = false,
  nextButtonDescribedBy,
  danger = false,
  error,
  errorPlace = "above",
  errorId,
  mainButtonId,
  currentStep,
  totalSteps,
  stepper: stepperProp,
  startContent,
  footerContent,
}: ModalFooterViewProps) {
  const shouldShowStepper =
    stepperProp !== undefined
      ? stepperProp
      : currentStep !== undefined && totalSteps !== undefined;
  const showStartBack = showBackButton && !showRemoveButton;
  const oneButton = changed !== undefined;
  const hasErrorLine = error !== undefined;
  const errorBeside = hasErrorLine && errorPlace === "beside";
  const mainButtonDescribedBy =
    [error && errorId, nextButtonDescribedBy].filter(Boolean).join(" ") ||
    undefined;

  return (
    <div
      className={`shrink-0 rounded-b-[inherit] border-t border-transparent bg-[var(--color-surface-default-primary)] px-5 pb-5 peer-data-more/body:border-[var(--color-border-default-secondary)] md:px-6 md:pb-6 ${
        hasErrorLine && !errorBeside ? "pt-[3px]" : "pt-[19px]"
      } ${errorBeside ? "flex flex-wrap gap-3 [align-items:last_baseline]" : ""}`}
      data-figma-node="22078:587758"
    >
      {hasErrorLine ? (
        <div
          role="alert"
          // The place for two lines reaches into the space over the buttons, so the dialog keeps
          // its size when words come. Under 150 wide it goes above them. One line stands at the
          // bottom of that place: at the top it would push the buttons up.
          className={
            errorBeside
              ? "-mt-[19px] flex min-h-10 flex-[1_1_150px] flex-col justify-end"
              : "mb-5 min-h-5"
          }
        >
          {error ? (
            <p
              id={errorId}
              className="motion-fade measure-small text-small-paragraph text-[var(--color-content-default-negative-primary)]"
            >
              {error}
            </p>
          ) : null}
        </div>
      ) : null}
      <div
        className={`relative flex flex-wrap items-center gap-2 ${errorBeside ? "ml-auto" : ""}`}
      >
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
          {oneButton ? (
            <>
              <Button
                id={mainButtonId}
                aria-describedby={changed ? mainButtonDescribedBy : undefined}
                type={changed && nextButtonForm ? "submit" : "button"}
                form={changed ? nextButtonForm : undefined}
                buttonType={changed ? "filled" : "outline"}
                size="medium"
                onClick={
                  !changed ? onCancel : nextButtonForm ? undefined : onNext
                }
                disabled={changed ? nextButtonDisabled : cancelButtonDisabled}
                loading={changed && nextButtonLoading}
                loadingText={nextButtonLoadingText}
                className={OFF_LABEL}
              >
                {/* Both labels stay, so the button is as wide as the longer one. */}
                <span className="grid justify-items-center">
                  <span
                    className={`col-start-1 row-start-1 ${changed ? "invisible" : ""}`}
                    aria-hidden={changed || undefined}
                  >
                    {cancelButtonText}
                  </span>
                  <span
                    className={`col-start-1 row-start-1 ${changed ? "" : "invisible"}`}
                    aria-hidden={!changed || undefined}
                  >
                    {nextButtonText}
                  </span>
                </span>
              </Button>
              <span role="status" className="sr-only">
                {changed ? changedMessage : null}
              </span>
            </>
          ) : null}
          {showCancelButton && !oneButton ? (
            <Button
              buttonType="outline"
              size="medium"
              onClick={onCancel}
              disabled={cancelButtonDisabled}
              loading={cancelButtonLoading}
              loadingText={cancelButtonLoadingText}
              className={OFF_LABEL}
            >
              {cancelButtonText}
            </Button>
          ) : null}
          {showNextButton && !oneButton ? (
            <Button
              id={mainButtonId}
              aria-describedby={mainButtonDescribedBy}
              type={nextButtonForm ? "submit" : "button"}
              form={nextButtonForm}
              buttonType={danger ? "outline" : "filled"}
              danger={danger}
              size="medium"
              onClick={nextButtonForm ? undefined : onNext}
              disabled={nextButtonDisabled}
              loading={nextButtonLoading}
              loadingText={nextButtonLoadingText}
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
