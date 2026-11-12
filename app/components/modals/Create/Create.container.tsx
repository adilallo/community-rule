"use client";

/**
 * Figma: "Modal / Create" (20874-172292)
 */

import { memo, useRef } from "react";
import { useVisualViewportHeight } from "../../../hooks";
import { CreateView } from "./Create.view";
import type { CreateProps } from "./Create.types";
import { useCreateModalA11y } from "./useCreateModalA11y";

const CreateContainer = memo<CreateProps>(
  ({
    isOpen,
    onClose,
    title,
    description,
    headerContent,
    children,
    footerContent,
    footerClassName,
    showBackButton = true,
    showNextButton = true,
    showCancelButton = false,
    showRemoveButton = false,
    onBack,
    onNext,
    onCancel,
    onRemove,
    backButtonText = "Back",
    cancelButtonText,
    nextButtonText = "Next",
    removeButtonText,
    nextButtonDisabled = false,
    currentStep,
    totalSteps,
    className = "",
    ariaLabel,
    ariaLabelledBy,
    backdropVariant = "default",
    stepper,
    kebabTriggerAriaLabel,
    kebabMenuAriaLabel,
    kebabMenuItems,
    belowCard,
    presentation = "dialog",
  }) => {
    const createRef = useRef<HTMLDivElement>(null);
    const overlayRef = useRef<HTMLDivElement>(null);
    const viewport = useVisualViewportHeight(
      isOpen && presentation === "sheet",
    );

    useCreateModalA11y(isOpen, onClose, createRef);

    return (
      <CreateView
        isOpen={isOpen}
        onClose={onClose}
        title={title}
        description={description}
        headerContent={headerContent}
        // eslint-disable-next-line react/no-children-prop
        children={children}
        footerContent={footerContent}
        footerClassName={footerClassName}
        showBackButton={showBackButton}
        showNextButton={showNextButton}
        showCancelButton={showCancelButton}
        showRemoveButton={showRemoveButton}
        onBack={onBack}
        onNext={onNext}
        onCancel={onCancel}
        onRemove={onRemove}
        backButtonText={backButtonText}
        cancelButtonText={cancelButtonText}
        nextButtonText={nextButtonText}
        removeButtonText={removeButtonText}
        nextButtonDisabled={nextButtonDisabled}
        currentStep={currentStep}
        totalSteps={totalSteps}
        className={className}
        ariaLabel={ariaLabel}
        ariaLabelledBy={ariaLabelledBy}
        createRef={createRef}
        overlayRef={overlayRef}
        backdropVariant={backdropVariant}
        stepper={stepper}
        kebabTriggerAriaLabel={kebabTriggerAriaLabel}
        kebabMenuAriaLabel={kebabMenuAriaLabel}
        kebabMenuItems={kebabMenuItems}
        belowCard={belowCard}
        presentation={presentation}
        viewportHeight={viewport?.height}
        viewportOffsetTop={viewport?.offsetTop}
      />
    );
  },
);

CreateContainer.displayName = "Create";

export default CreateContainer;
