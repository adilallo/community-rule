"use client";

import { memo } from "react";
import TextInput from "../../controls/TextInput";
import Alert from "../Alert";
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
  saveFailed,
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
        {saveFailed ? (
          <Alert
            type="banner"
            status="danger"
            size="s"
            title={copy.saveFailedTitle}
            description={copy.saveFailedDescription}
            hasLeadingIcon
            hasBodyText
            hasTrailingIcon={false}
            className="w-full"
          />
        ) : null}
        <TextInput
          hasHelpIcon={false}
          label={copy.dateLabel}
          placeholder={copy.datePlaceholder}
          value={dateValue}
          disabled={saveBusy}
          onChange={(e) => onDateChange(e.target.value)}
        />
        <TextInput
          hasHelpIcon={false}
          label={copy.howLabel}
          placeholder={copy.howPlaceholder}
          value={howValue}
          disabled={saveBusy}
          onChange={(e) => onHowChange(e.target.value)}
        />
      </CreateModalBody>

      <ModalFooter
        showCancelButton
        showNextButton
        cancelButtonText={copy.cancel}
        nextButtonText={copy.save}
        cancelButtonDisabled={saveBusy}
        nextButtonDisabled={saveBusy}
        onCancel={onClose}
        onNext={onSave}
      />
    </CreateModalFrame>
  );
});

RecordAgreementView.displayName = "RecordAgreementView";
