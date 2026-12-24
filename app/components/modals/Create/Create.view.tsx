"use client";

import ModalFooter from "../ModalFooter";
import ModalHeader from "../ModalHeader";
import { CreateModalBody } from "./CreateModalBody.view";
import CreateModalFrame from "./CreateModalFrame.container";
import type { CreateViewProps } from "./Create.types";

export function CreateView({
  isOpen,
  onClose,
  title,
  description,
  headerContent,
  children,
  footerContent,
  footerClassName,
  showBackButton,
  showNextButton,
  showCancelButton,
  showRemoveButton,
  onBack,
  onNext,
  onCancel,
  onRemove,
  backButtonText,
  cancelButtonText,
  nextButtonText,
  removeButtonText,
  nextButtonDisabled,
  currentStep,
  totalSteps,
  className,
  ariaLabel,
  ariaLabelledBy,
  createRef,
  overlayRef,
  size,
  width,
  stepper,
  kebabTriggerAriaLabel,
  kebabMenuAriaLabel,
  kebabMenuItems,
  belowCard,
  presentation,
}: CreateViewProps) {
  return (
    <CreateModalFrame
      isOpen={isOpen}
      onOverlayClick={onClose}
      className={className}
      ariaLabel={ariaLabel}
      ariaLabelledBy={ariaLabelledBy}
      overlayRef={overlayRef}
      dialogRef={createRef}
      belowCard={belowCard}
      presentation={presentation}
      width={width}
    >
      <ModalHeader
        onClose={onClose}
        moreOptionsAriaLabel={kebabTriggerAriaLabel}
        menuAriaLabel={kebabMenuAriaLabel}
        menuItems={kebabMenuItems}
        showMoreOptionsButton={(kebabMenuItems?.length ?? 0) > 0}
      />

      <CreateModalBody
        title={title}
        description={description}
        size={size}
        header={headerContent}
      >
        {children}
      </CreateModalBody>

      <ModalFooter
        size={size}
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
        stepper={stepper}
        footerContent={footerContent}
        className={footerClassName}
      />
    </CreateModalFrame>
  );
}
