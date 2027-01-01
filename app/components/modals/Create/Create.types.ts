import type { ReactNode, RefObject } from "react";
import type { ModalFooterProps } from "../ModalFooter";
import type { ModalHeaderMenuItem } from "../ModalHeader/ModalHeader.types";
import type { CreateModalBodyProps } from "./CreateModalBody.types";
import type { CreateModalPresentationValue } from "./CreateModalFrame.types";

export interface CreateProps extends ModalFooterProps {
  isOpen: boolean;
  onClose: () => void;
  /**
   * Set this while the dialog shows one part of a longer list. An arrow then
   * takes the place of Close, and the arrow, Escape and a press outside all
   * call this and never `onClose`. Focus moves to the heading, or stays in a
   * field with `autoFocus`, and goes back to the control that opened the part.
   * That control needs an `id` of its own that stays the same.
   */
  onHeaderBack?: () => void;
  /** @default "Back" */
  backAriaLabel?: string;
  /** One button in the top bar, across from Close or the arrow. */
  headerAction?: ReactNode;
  /** Default header: title + description. Omit to use title/description. */
  title?: string;
  description?: ReactNode;
  /** Custom header slot. When set, replaces title/description for full control. */
  headerContent?: ReactNode;
  children?: ReactNode;
  /** The part of the dialog that shows now. Another one fades in. */
  section?: string;
  /**
   * The other parts of the dialog, so it opens with the height of the tallest.
   * They are measured and never shown, so leave out `autoFocus`.
   */
  otherSections?: CreateModalBodyProps[];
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
