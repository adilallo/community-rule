"use client";

/**
 * Figma: "Dialog" (see registry)
 */

import { memo, useId, useRef } from "react";
import { useCreateModalA11y } from "../Create/useCreateModalA11y";
import { DialogView } from "./Dialog.view";
import type { DialogProps } from "./Dialog.types";

const DialogContainer = memo<DialogProps>((props) => {
  const dialogRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const autoTitleId = useId();

  useCreateModalA11y(props.isOpen, props.onClose, dialogRef);

  return (
    <DialogView
      {...props}
      titleId={props.ariaLabelledBy ?? autoTitleId}
      overlayRef={overlayRef}
      dialogRef={dialogRef}
    />
  );
});

DialogContainer.displayName = "Dialog";

export default DialogContainer;
