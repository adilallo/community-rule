import type { ReactNode, RefObject } from "react";
import type { CreateModalBodySizeValue } from "../Create/CreateModalBody.view";
import type { CreateModalWidthValue } from "../Create/CreateModalFrame.types";

export interface DialogProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  /** Primary actions row (e.g. Cancel + Confirm) — use design-system `Button`s. */
  footer: ReactNode;
  /** Optional body below the title block (scrolls when tall). */
  children?: ReactNode;
  className?: string;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  /**
   * `small` is the 20/28 title with S buttons, `medium` the 28/36 title with M
   * buttons. Match the size of the `Button`s in `footer`.
   * @default "small"
   */
  size?: CreateModalBodySizeValue;
  /**
   * Card width from 640px.
   * @default 546
   */
  width?: CreateModalWidthValue;
}

export interface DialogViewProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  footer: ReactNode;
  children?: ReactNode;
  className: string;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  titleId: string;
  size: CreateModalBodySizeValue;
  width: CreateModalWidthValue;
  overlayRef: RefObject<HTMLDivElement | null>;
  dialogRef: RefObject<HTMLDivElement | null>;
}
