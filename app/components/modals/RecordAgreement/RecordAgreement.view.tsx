"use client";

import { memo } from "react";
import TextArea from "../../controls/TextArea";
import TextInput from "../../controls/TextInput";
import CreateModalBody from "../Create/CreateModalBody.container";
import CreateModalFrame from "../Create/CreateModalFrame.container";
import ModalFooter from "../ModalFooter";
import ModalHeader from "../ModalHeader";
import type { RecordAgreementViewProps } from "./RecordAgreement.types";

export const RecordAgreementView = memo(function RecordAgreementView({
  isOpen,
  onClose,
  className,
  dialogRef,
  overlayRef,
  titleId,
  copy,
  dateValue,
  howValue,
  onDateChange,
  onHowChange,
  onSave,
  saveBusy,
  error,
}: RecordAgreementViewProps) {
  return (
    <CreateModalFrame
      isOpen={isOpen}
      onOverlayClick={onClose}
      className={className}
      ariaLabel={copy.title}
      ariaLabelledBy={titleId}
      overlayRef={overlayRef}
      dialogRef={dialogRef}
    >
      <ModalHeader
        onClose={onClose}
        showMoreOptionsButton={false}
        closeButtonAriaLabel={copy.closeDialogAriaLabel}
      />

      <CreateModalBody
        title={copy.title}
        description={copy.description}
        titleId={titleId}
      >
        <TextInput
          hasHelpIcon={false}
          label={copy.dateLabel}
          placeholder={copy.datePlaceholder}
          value={dateValue}
          disabled={saveBusy}
          onChange={(e) => onDateChange(e.target.value)}
        />
        <TextArea
          className="py-[9px] [--field-area-min:68px] md:[--field-area-min:44px]"
          label={copy.howLabel}
          placeholder={copy.howPlaceholder}
          value={howValue}
          disabled={saveBusy}
          // The page, the PDF and RULE.md each print this as one line of text.
          onChange={(e) =>
            onHowChange(e.target.value.replace(/\s*\n\s*/g, " "))
          }
        />
      </CreateModalBody>

      <ModalFooter
        showCancelButton
        showNextButton
        cancelButtonText={copy.cancel}
        nextButtonText={copy.save}
        cancelButtonDisabled={saveBusy}
        nextButtonLoading={saveBusy}
        nextButtonLoadingText={copy.saving}
        error={error}
        errorPlace="beside"
        onCancel={onClose}
        onNext={onSave}
      />
    </CreateModalFrame>
  );
});

RecordAgreementView.displayName = "RecordAgreementView";
