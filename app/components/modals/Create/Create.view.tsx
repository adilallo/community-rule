"use client";

import ModalFooter from "../ModalFooter";
import ModalHeader from "../ModalHeader";
import CreateModalBody from "./CreateModalBody.container";
import CreateModalFrame from "./CreateModalFrame.container";
import { TallestSection } from "./TallestSection";
import type { CreateViewProps } from "./Create.types";

export function CreateView({
  isOpen,
  onClose,
  onHeaderBack,
  backAriaLabel,
  headerAction,
  title,
  description,
  headerContent,
  children,
  section,
  otherSections,
  className,
  ariaLabel,
  ariaLabelledBy,
  createRef,
  overlayRef,
  kebabTriggerAriaLabel,
  kebabMenuAriaLabel,
  kebabMenuItems,
  belowCard,
  presentation,
  ...footer
}: CreateViewProps) {
  return (
    <CreateModalFrame
      isOpen={isOpen}
      onOverlayClick={onHeaderBack ?? onClose}
      className={className}
      ariaLabel={ariaLabel ?? (ariaLabelledBy ? undefined : title)}
      ariaLabelledBy={ariaLabelledBy}
      overlayRef={overlayRef}
      dialogRef={createRef}
      belowCard={belowCard}
      presentation={presentation}
    >
      <ModalHeader
        onClose={onClose}
        onBack={onHeaderBack}
        backAriaLabel={backAriaLabel}
        action={headerAction}
        moreOptionsAriaLabel={kebabTriggerAriaLabel}
        menuAriaLabel={kebabMenuAriaLabel}
        menuItems={kebabMenuItems}
        showMoreOptionsButton={(kebabMenuItems?.length ?? 0) > 0}
      />

      <CreateModalBody
        title={title}
        description={description}
        header={headerContent}
        section={section}
      >
        {children}
      </CreateModalBody>

      <ModalFooter {...footer} />
      {otherSections ? <TallestSection sections={otherSections} /> : null}
    </CreateModalFrame>
  );
}
