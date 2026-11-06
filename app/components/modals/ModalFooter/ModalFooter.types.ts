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
  nextButtonDisabled?: boolean;
  currentStep?: number;
  totalSteps?: number;
  /**
   * Whether to show the stepper component in the footer (Figma prop).
   * Defaults to true if currentStep and totalSteps are provided.
   * @default true
   */
  stepper?: boolean;
  footerContent?: React.ReactNode;
  className?: string;
}

/** Left footer slot for confirm-dialog cancel; matches Back (`left` / `top` 16 / 12). */
export const MODAL_FOOTER_START_SLOT_CLASS =
  "absolute left-[16px] top-[12px] flex min-h-[40px] items-center";
