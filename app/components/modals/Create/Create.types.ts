import type { ReactNode, RefObject } from "react";
import type { ModalFooterProps } from "../ModalFooter";
import type { ModalHeaderMenuItem } from "../ModalHeader/ModalHeader.types";
import type { CreateModalPresentationValue } from "./CreateModalFrame.types";

export interface CreateProps extends ModalFooterProps {
  isOpen: boolean;
  onClose: () => void;
  /** Default header: title + description. Omit to use title/description. */
  title?: string;
  description?: string;
  /** Custom header slot. When set, replaces title/description for full control. */
  headerContent?: ReactNode;
  children?: ReactNode;
  className?: string;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  kebabTriggerAriaLabel?: string;
  kebabMenuAriaLabel?: string;
  kebabMenuItems?: ModalHeaderMenuItem[];
  /** Rendered below the dialog card on the backdrop (e.g. “Back to home”). */
  belowCard?: ReactNode;
  /**
   * Layout below 640px.
   * @default "fullscreen"
   */
  presentation?: CreateModalPresentationValue;
}

export interface CreateViewProps extends CreateProps {
  createRef: RefObject<HTMLDivElement | null>;
  overlayRef: RefObject<HTMLDivElement | null>;
}
