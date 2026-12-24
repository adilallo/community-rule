"use client";

import CreateModalFrame from "../Create/CreateModalFrame.container";
import ModalHeader from "../ModalHeader";
import type { LoginViewProps } from "./Login.types";

export function LoginView({
  isOpen,
  onClose,
  children,
  belowCard,
  showCloseButton = true,
  className,
  ariaLabel,
  ariaLabelledBy,
  dialogRef,
  overlayRef,
  usePortal,
  backdropVariant = "default",
}: LoginViewProps) {
  const isSolid = backdropVariant === "solid";

  return (
    <CreateModalFrame
      isOpen={isOpen}
      onOverlayClick={onClose}
      className={className}
      ariaLabel={ariaLabel}
      ariaLabelledBy={ariaLabelledBy}
      overlayRef={overlayRef}
      dialogRef={dialogRef}
      usePortal={usePortal}
      backdrop={isSolid ? "solid" : "dim"}
      belowCard={
        belowCard ? (
          <div
            className={`text-small-paragraph ${
              isSolid
                ? "text-[var(--color-content-invert-tertiary)]"
                : "text-[var(--color-content-default-primary)]"
            }`}
          >
            {belowCard}
          </div>
        ) : undefined
      }
    >
      <ModalHeader
        onClose={onClose}
        showCloseButton={showCloseButton}
        showMoreOptionsButton={false}
      />
      {children}
    </CreateModalFrame>
  );
}
