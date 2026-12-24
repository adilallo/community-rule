import type { ReactNode, RefObject } from "react";
import type { ModalFooterProps } from "../ModalFooter";

/** The buttons are the settings of {@link ModalFooterProps}. */
export interface DialogProps extends ModalFooterProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  /** Optional body below the title block (scrolls when tall). */
  children?: ReactNode;
  className?: string;
  ariaLabel?: string;
  ariaLabelledBy?: string;
}

export interface DialogViewProps extends DialogProps {
  titleId: string;
  overlayRef: RefObject<HTMLDivElement | null>;
  dialogRef: RefObject<HTMLDivElement | null>;
}
