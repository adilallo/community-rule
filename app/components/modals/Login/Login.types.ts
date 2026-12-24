import type { ReactNode, RefObject } from "react";

export type LoginBackdropVariant = "default" | "solid";

export interface LoginProps {
  isOpen: boolean;
  onClose: () => void;
  /** `CreateModalBody` and `ModalFooter`, as in every dialog. */
  children?: ReactNode;
  /**
   * Link on the backdrop below the card (e.g. “Back to home”). It takes its
   * color and size from there. Phones have no room below the card, so there
   * the footer shows it through `LoginBackLink`.
   */
  belowCard?: ReactNode;
  /** Close control in the modal header. Default true. */
  showCloseButton?: boolean;
  className?: string;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  /**
   * When false, render the overlay in the React tree instead of `document.body`.
   * Use on the dedicated `/login` page so the shell (and heading) mount on first paint
   * (more reliable across engines).
   */
  usePortal?: boolean;
  /**
   * `default` dims the page behind with black at 60%, as every dialog does.
   * `solid` is the full yellow page used where there is nothing behind.
   */
  backdropVariant?: LoginBackdropVariant;
}

export interface LoginViewProps extends LoginProps {
  dialogRef: RefObject<HTMLDivElement | null>;
  overlayRef: RefObject<HTMLDivElement | null>;
}
