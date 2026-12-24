"use client";

import { memo } from "react";
import ModalFooter from "../ModalFooter";
import ModalHeader from "../ModalHeader";
import { CreateModalBody } from "../Create/CreateModalBody.view";
import CreateModalFrame from "../Create/CreateModalFrame.container";
import type { DialogViewProps } from "./Dialog.types";

export const DialogView = memo(function DialogView({
  isOpen,
  onClose,
  title,
  description,
  footer,
  children,
  className,
  ariaLabel,
  ariaLabelledBy,
  titleId,
  size,
  width,
  overlayRef,
  dialogRef,
}: DialogViewProps) {
  return (
    <CreateModalFrame
      isOpen={isOpen}
      onOverlayClick={onClose}
      className={className}
      ariaLabel={ariaLabel}
      ariaLabelledBy={ariaLabelledBy}
      overlayRef={overlayRef}
      dialogRef={dialogRef}
      width={width}
    >
      <ModalHeader onClose={onClose} showMoreOptionsButton={false} />

      <CreateModalBody
        title={title}
        description={description}
        size={size}
        titleId={titleId}
      >
        {children}
      </CreateModalBody>

      <ModalFooter
        size={size}
        showBackButton={false}
        showNextButton={false}
        stepper={false}
        footerContent={
          <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
            {footer}
          </div>
        }
      />
    </CreateModalFrame>
  );
});

DialogView.displayName = "DialogView";
