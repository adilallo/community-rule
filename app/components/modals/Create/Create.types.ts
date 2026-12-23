import type { RefObject } from "react";
import type { CreateModalBodySizeValue } from "./CreateModalBody.view";
import type {
  CreateModalPresentationValue,
  CreateModalWidthValue,
} from "./CreateModalFrame.types";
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
  /**
   * `small` is the 20/28 title with S buttons under a thin line, used by the
   * confirm prompts. `medium` is the 28/36 title with M buttons.
   * @default "medium"
   */
  size?: CreateModalBodySizeValue;
  /**
   * Card width from 640px.
   * @default 560
   */
  width?: CreateModalWidthValue;
  /** Passed through to ModalFooter; set explicitly when step visibility must not infer from steps alone. */
  stepper?: boolean;
  kebabTriggerAriaLabel?: string;
  kebabMenuAriaLabel?: string;
  kebabMenuItems?: ModalHeaderMenuItem[];
  /** Rendered below the dialog card on the backdrop (e.g. “Back to home”). */
  belowCard?: React.ReactNode;
  /**
   * Layout below 640px.
   * @default "fullscreen"
   */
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
  size: CreateModalBodySizeValue;
  width: CreateModalWidthValue;
  stepper?: boolean;
  kebabTriggerAriaLabel?: string;
  kebabMenuAriaLabel?: string;
  kebabMenuItems?: ModalHeaderMenuItem[];
  belowCard?: React.ReactNode;
  presentation: CreateModalPresentationValue;
}
