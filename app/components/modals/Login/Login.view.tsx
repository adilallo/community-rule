"use client";

import { useMemo } from "react";
import { createPortal } from "react-dom";
import { createOverlayPointerClose } from "../Create/overlayPointerClose";
import ModalHeader from "../ModalHeader";
import type { LoginBackdropVariant, LoginViewProps } from "./Login.types";

const backdropClasses: Record<LoginBackdropVariant, string> = {
  solid: "bg-[var(--color-surface-invert-brand-primary)]",
  blurredYellow:
    "bg-[var(--color-surface-invert-brand-primary)]/85 backdrop-blur-md supports-[backdrop-filter]:bg-[var(--color-surface-invert-brand-primary)]/75",
};

export function LoginView({
  isOpen,
  onClose,
  children,
  belowCard,
  showCloseButton,
  className,
  ariaLabel,
  ariaLabelledBy,
  dialogRef,
  backdropRef,
  portalReady,
  usePortal,
  backdropVariant,
  viewportHeight,
  viewportOffsetTop,
}: LoginViewProps) {
  const overlayPointer = useMemo(
    () => createOverlayPointerClose(onClose),
    [onClose],
  );

  if (!isOpen) return null;
  if (usePortal && !portalReady) return null;

  const phoneSheetStyle =
    viewportHeight != null
      ? {
          top: viewportOffsetTop ?? 0,
          bottom: "auto" as const,
          height: viewportHeight,
          maxHeight: viewportHeight,
        }
      : undefined;

  const belowCardLink = belowCard ? (
    <div
      className="shrink-0 text-center"
      onClick={(e) => e.stopPropagation()}
    >
      {belowCard}
    </div>
  ) : null;

  const content = (
    <div
      ref={backdropRef}
      className={`fixed inset-0 z-[9998] flex flex-col items-center gap-6 overflow-y-auto px-4 py-8 max-md:items-stretch max-md:justify-end max-md:overflow-hidden max-md:px-0 max-md:py-0 md:justify-start ${backdropClasses[backdropVariant]}`}
      style={phoneSheetStyle}
      {...overlayPointer}
      role="presentation"
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        className={`section-clear mx-auto my-auto flex min-h-0 max-h-[90vh] w-full max-w-[560px] shrink-0 flex-col overflow-hidden rounded-[var(--radius-500)] bg-[var(--color-surface-default-primary)] shadow-[0px_0px_48px_0px_rgba(0,0,0,0.1)] z-[9999] max-md:my-0 max-md:h-full max-md:max-h-full max-md:max-w-none max-md:rounded-none ${className}`}
      >
        <ModalHeader
          onClose={onClose}
          showCloseButton={showCloseButton}
          showMoreOptionsButton={false}
        />
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden px-6 pb-8 pt-0">
          {children}
          {belowCardLink ? (
            <div className="shrink-0 pt-4 md:hidden">{belowCardLink}</div>
          ) : null}
        </div>
      </div>
      {belowCardLink ? (
        <div className="hidden md:block">{belowCardLink}</div>
      ) : null}
    </div>
  );

  if (usePortal) {
    return createPortal(content, document.body);
  }

  return content;
}
