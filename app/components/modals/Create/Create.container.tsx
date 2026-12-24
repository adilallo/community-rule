"use client";

/**
 * Figma: "Overlay / Modal / Card" (24973:1852)
 */

import { memo, useRef } from "react";
import { CreateView } from "./Create.view";
import type { CreateProps } from "./Create.types";
import { useCreateModalA11y } from "./useCreateModalA11y";

const CreateContainer = memo<CreateProps>(
  ({ showBackButton = true, showNextButton = true, ...props }) => {
    const createRef = useRef<HTMLDivElement>(null);
    const overlayRef = useRef<HTMLDivElement>(null);

    useCreateModalA11y(props.isOpen, props.onClose, createRef);

    return (
      <CreateView
        {...props}
        showBackButton={showBackButton}
        showNextButton={showNextButton}
        createRef={createRef}
        overlayRef={overlayRef}
      />
    );
  },
);

CreateContainer.displayName = "Create";

export default CreateContainer;
