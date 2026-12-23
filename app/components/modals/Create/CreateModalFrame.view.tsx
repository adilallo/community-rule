"use client";

import { useMemo, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { createOverlayPointerClose } from "./overlayPointerClose";

/** Matches {@link CreateView} overlay options — shared with {@link DialogView}. */
export type CreateModalBackdropVariant = "default" | "blurredYellow";

const backdropOverlayClasses: Record<CreateModalBackdropVariant, string> = {
  default: "fixed inset-0 bg-black/50 z-[9998]",
  blurredYellow:
    "fixed inset-0 z-[9998] bg-[var(--color-surface-invert-brand-primary)]/85 backdrop-blur-md supports-[backdrop-filter]:bg-[var(--color-surface-invert-brand-primary)]/75",
};

export type CreateModalPresentationValue = "dialog" | "sheet";

export type CreateModalFrameViewProps = {
  isOpen: boolean;
  onOverlayClick: () => void;
  backdropVariant: CreateModalBackdropVariant;
  className: string;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  overlayRef: RefObject<HTMLDivElement | null>;
  dialogRef: RefObject<HTMLDivElement | null>;
  children: ReactNode;
  /** Rendered below the dialog card on the backdrop (e.g. “Back to home”). */
  belowCard?: ReactNode;
  /**
   * `sheet` is full-viewport below `sm` (Figma 320–639) and a 546px dialog
   * from `sm` (640). `dialog` is the centered card used by Create and Dialog.
   */
  presentation?: CreateModalPresentationValue;
  /** Visible viewport height so a phone sheet footer rides above the keyboard. */
  viewportHeight?: number;
  /** `visualViewport.offsetTop`, so the sheet tracks the visible region on iOS. */
  viewportOffsetTop?: number;
};

/**
 * Portal + dimmed overlay + centered dialog shell used by Create and Dialog.
 */
export function CreateModalFrameView({
  isOpen,
  onOverlayClick,
  backdropVariant,
  className,
  ariaLabel,
  ariaLabelledBy,
  overlayRef,
  dialogRef,
  children,
  belowCard,
  presentation = "dialog",
  viewportHeight,
  viewportOffsetTop,
}: CreateModalFrameViewProps) {
  const overlayPointer = useMemo(
    () => createOverlayPointerClose(onOverlayClick),
    [onOverlayClick],
  );

  if (!isOpen) return null;

  const isSheet = presentation === "sheet";
  const overlayLayout = isSheet
    ? "flex flex-col items-stretch justify-end overflow-hidden p-0 sm:items-center sm:justify-start sm:gap-6 sm:overflow-y-auto sm:px-4 sm:py-8"
    : "flex flex-col items-center justify-start gap-6 overflow-y-auto px-4 py-8";
  const sheetHeight =
    viewportHeight != null ? "h-full max-h-full" : "h-dvh max-h-dvh";
  const dialogShell = isSheet
    ? `flex ${sheetHeight} min-h-0 w-full shrink-0 flex-col overflow-visible rounded-none bg-[var(--color-surface-default-primary)] shadow-[0px_0px_48px_0px_rgba(0,0,0,0.1)] z-[9999] sm:mx-auto sm:my-auto sm:h-auto sm:max-h-[90vh] sm:w-[546px] sm:max-w-[546px] sm:rounded-[var(--radius-500)]`
    : "mx-auto my-auto flex min-h-0 max-h-[90vh] w-full max-w-[560px] shrink-0 flex-col overflow-visible rounded-[var(--radius-500)] bg-[var(--color-surface-default-primary)] shadow-[0px_0px_48px_0px_rgba(0,0,0,0.1)] z-[9999]";
  const overlayStyle =
    isSheet && viewportHeight != null
      ? {
          top: viewportOffsetTop ?? 0,
          bottom: "auto" as const,
          height: viewportHeight,
          maxHeight: viewportHeight,
        }
      : undefined;

  const content = (
    <div
      ref={overlayRef}
      className={`${backdropOverlayClasses[backdropVariant]} ${overlayLayout}`}
      style={overlayStyle}
      {...overlayPointer}
      role="presentation"
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        className={`section-clear ${dialogShell} ${className}`}
      >
        <div
          className={`flex min-h-0 min-w-0 w-full flex-1 flex-col rounded-[inherit] ${
            isSheet ? "overflow-hidden" : "overflow-y-auto"
          }`}
        >
          {children}
        </div>
      </div>
      {belowCard ? (
        <div
          className={`shrink-0 ${isSheet ? "hidden sm:block" : ""}`}
          onClick={(e) => e.stopPropagation()}
        >
          {belowCard}
        </div>
      ) : null}
    </div>
  );

  if (typeof window !== "undefined") {
    return createPortal(content, document.body);
  }

  return null;
}
