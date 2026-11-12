import type { RefObject } from "react";
import type {
  CreateModalBackdropVariant,
  CreateModalPresentationValue,
} from "./CreateModalFrame.view";
import type { ModalHeaderMenuItem } from "../ModalHeader/ModalHeader.types";

export interface CreateProps {
  isOpen: boolean;
  onClose: () => void;
  /** Default header: title + description. Omit to use title/description. */
  title?: string;
  description?: string;
  /** Custom header slot. When set, replaces title/description for full control. */
  headerContent?: React.ReactNode;
  children?: React.ReactNode;
  footerContent?: React.ReactNode;
  /** Optional class on {@link ModalFooter} shell (e.g. taller custom footer). */
  footerClassName?: string;
  showBackButton?: boolean;
  showNextButton?: boolean;
  showCancelButton?: boolean;
  showRemoveButton?: boolean;
  onBack?: () => void;
  onNext?: () => void;
  onCancel?: () => void;
  onRemove?: () => void;
  backButtonText?: string;
  cancelButtonText?: string;
  nextButtonText?: string;
  removeButtonText?: string;
  nextButtonDisabled?: boolean;
  currentStep?: number;
  totalSteps?: number;
  className?: string;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  /** Figma / design alignment (unused in implementation). */
  createBlockArray?: boolean;
  textInput?: boolean;
  textArea?: boolean;
  multiSelect?: boolean;
  upload?: boolean;
  proportion?: boolean;
  /**
   * Backdrop behind the dialog. `blurredYellow` matches the login-style blurred brand overlay.
   * @default "default"
   */
  backdropVariant?: CreateModalBackdropVariant;
  /** Passed through to ModalFooter; set explicitly when step visibility must not infer from steps alone. */
  stepper?: boolean;
  kebabTriggerAriaLabel?: string;
  kebabMenuAriaLabel?: string;
  kebabMenuItems?: ModalHeaderMenuItem[];
  /** Rendered below the dialog card on the backdrop (e.g. “Back to home”). */
  belowCard?: React.ReactNode;
  /** `sheet` is the phone full-viewport layout used by Ask an organizer. */
  presentation?: CreateModalPresentationValue;
}

export interface CreateViewProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  headerContent?: React.ReactNode;
  children?: React.ReactNode;
  footerContent?: React.ReactNode;
  footerClassName?: string;
  showBackButton: boolean;
  showNextButton: boolean;
  showCancelButton: boolean;
  showRemoveButton: boolean;
  onBack?: () => void;
  onNext?: () => void;
  onCancel?: () => void;
  onRemove?: () => void;
  backButtonText: string;
  cancelButtonText?: string;
  nextButtonText: string;
  removeButtonText?: string;
  nextButtonDisabled: boolean;
  currentStep?: number;
  totalSteps?: number;
  className: string;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  createRef: RefObject<HTMLDivElement | null>;
  overlayRef: RefObject<HTMLDivElement | null>;
  backdropVariant: CreateModalBackdropVariant;
  stepper?: boolean;
  kebabTriggerAriaLabel?: string;
  kebabMenuAriaLabel?: string;
  kebabMenuItems?: ModalHeaderMenuItem[];
  belowCard?: React.ReactNode;
  presentation: CreateModalPresentationValue;
  viewportHeight?: number;
  /** `visualViewport.offsetTop`, so a phone sheet tracks the visible region on iOS. */
  viewportOffsetTop?: number;
}
