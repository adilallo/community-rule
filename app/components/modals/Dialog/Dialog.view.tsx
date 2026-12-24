"use client";

import { memo } from "react";
import ModalFooter from "../ModalFooter";
import ModalHeader from "../ModalHeader";
import CreateModalBody from "../Create/CreateModalBody.container";
import CreateModalFrame from "../Create/CreateModalFrame.container";
import type { DialogViewProps } from "./Dialog.types";

export const DialogView = memo(function DialogView({
  isOpen,
  onClose,
  title,
  description,
  children,
  className,
  ariaLabel,
  ariaLabelledBy: _ariaLabelledBy,
  titleId,
  overlayRef,
  dialogRef,
  ...footer
}: DialogViewProps) {
  return (
    <CreateModalFrame
      isOpen={isOpen}
      onOverlayClick={onClose}
      className={className}
      ariaLabel={ariaLabel}
      ariaLabelledBy={titleId}
      overlayRef={overlayRef}
      dialogRef={dialogRef}
    >
      <ModalHeader onClose={onClose} showMoreOptionsButton={false} />

      <CreateModalBody
        title={title}
        description={description}
        titleId={titleId}
      >
        {children}
      </CreateModalBody>

      <ModalFooter {...footer} />
    </CreateModalFrame>
  );
});

DialogView.displayName = "DialogView";
