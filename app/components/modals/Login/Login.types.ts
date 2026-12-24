export type LoginBackdropVariant = "default" | "solid";

export interface LoginProps {
  isOpen: boolean;
  onClose: () => void;
  children?: React.ReactNode;
  /** Rendered below the dialog card (e.g. “Back to home”) on the dimmed backdrop */
  belowCard?: React.ReactNode;
  /** Close control in the modal header. Default true. */
  showCloseButton?: boolean;
  className?: string;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  /**
   * When false, render the overlay in the React tree instead of `document.body`.
   * Use on the dedicated `/login` page so the shell (and heading) mount on first paint
   * without waiting for a portal gate (more reliable across engines).
   */
  usePortal?: boolean;
  /**
   * `default` dims the page behind with black at 60%, as every dialog does.
   * `solid` is the full yellow page used where there is nothing behind.
   */
  backdropVariant?: LoginBackdropVariant;
}

export interface LoginViewProps {
  isOpen: boolean;
  onClose: () => void;
  children?: React.ReactNode;
  belowCard?: React.ReactNode;
  showCloseButton: boolean;
  className: string;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  dialogRef: React.RefObject<HTMLDivElement | null>;
  backdropRef: React.RefObject<HTMLDivElement | null>;
  /** False until client mount — avoids SSR/client HTML mismatch for createPortal. */
  portalReady: boolean;
  usePortal: boolean;
  backdropVariant: LoginBackdropVariant;
  /** Visible viewport height on phones so the footer rides above the keyboard. */
  viewportHeight?: number;
  /** `visualViewport.offsetTop`, so the sheet tracks the visible region on iOS. */
  viewportOffsetTop?: number;
}
