import type { ReactNode } from "react";

export interface ModalFooterProps {
  showBackButton?: boolean;
  showNextButton?: boolean;
  /**
   * Outline **Cancel** in the trailing group, left of Next (Overlay / Modal / Card).
   */
  showCancelButton?: boolean;
  /**
   * Danger **Remove** in the left footer slot (selected create-flow modules).
   * Takes the left slot instead of Back when both would otherwise show.
   */
  showRemoveButton?: boolean;
  onBack?: () => void;
  onNext?: () => void;
  onCancel?: () => void;
  onRemove?: () => void;
  /**
   * Custom back button text. If not provided, uses localized "Back" from common.json
   */
  backButtonText?: string;
  /**
   * Custom cancel button text. If not provided, uses localized "Cancel" from common.json
   */
  cancelButtonText?: string;
  /**
   * Custom next button text. If not provided, uses localized "Next" from common.json
   */
  nextButtonText?: string;
  /**
   * Custom remove button text. If not provided, uses localized "Remove" from common.json
   */
  removeButtonText?: string;
  /**
   * Set this to make Cancel and Next one button: Cancel while false, Next
   * while true. It is one element throughout, so focus and width stay put.
   */
  changed?: boolean;
  /**
   * What a screen reader hears when `changed` turns true. If not provided,
   * uses "You can save your changes." from common.json
   */
  changedMessage?: string;
  nextButtonDisabled?: boolean;
  cancelButtonDisabled?: boolean;
  /** Id of the form the main button submits. It then ignores `onNext`. */
  nextButtonForm?: string;
  /** Focuses the main button when it appears (e.g. Close after a form is sent). */
  nextButtonAutoFocus?: boolean;
  /** Draws the main button as an outlined danger action (Delete, Remove). */
  danger?: boolean;
  currentStep?: number;
  totalSteps?: number;
  /**
   * Whether to show the stepper component in the footer (Figma prop).
   * Defaults to true if currentStep and totalSteps are provided.
   * @default true
   */
  stepper?: boolean;
  /** At the left, before Remove or Back (e.g. Copy link). */
  startContent?: ReactNode;
  /** At the right, before Cancel and Next (e.g. Try again). */
  footerContent?: ReactNode;
}
