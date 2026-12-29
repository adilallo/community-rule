import type { ReactNode, RefObject } from "react";

/**
 * How the dialog sits below 640px. From 640px every dialog is a centered card.
 * - `fullscreen`: fills the visible viewport
 * - `bottomSheet`: hugs its content at the bottom edge (short prompts)
 */
export type CreateModalPresentationValue = "fullscreen" | "bottomSheet";

/**
 * - `dim`: the page behind shows through black at 60%
 * - `solid`: a full yellow page, where there is nothing behind (`/login`)
 */
export type CreateModalBackdropValue = "dim" | "solid";

export interface CreateModalFrameProps {
  isOpen: boolean;
  onOverlayClick: () => void;
  className?: string;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  overlayRef: RefObject<HTMLDivElement | null>;
  dialogRef: RefObject<HTMLDivElement | null>;
  children: ReactNode;
  /** Rendered below the card, on the scrim (e.g. "Back to home"). */
  belowCard?: ReactNode;
  /** @default "fullscreen" */
  presentation?: CreateModalPresentationValue;
  /** @default "dim" */
  backdrop?: CreateModalBackdropValue;
  /**
   * When false, renders in place instead of in `document.body`, so the dialog
   * is in the server's HTML and works before scripts load.
   * @default true
   */
  usePortal?: boolean;
}

export interface CreateModalFrameViewProps extends CreateModalFrameProps {
  /** True while a tap can still be the second tap on the opening button. */
  isJustOpened: () => boolean;
  /** Visible viewport height, so the footer rides above a phone keyboard. */
  viewportHeight?: number;
  /** `visualViewport.offsetTop`, so the dialog tracks the visible region on iOS. */
  viewportOffsetTop?: number;
}
