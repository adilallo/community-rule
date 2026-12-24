"use client";

import { memo } from "react";
import Button from "../../buttons/Button";
import TextInput from "../../controls/TextInput";
import Alert from "../Alert";
import { CreateModalBody } from "../Create/CreateModalBody.view";
import CreateModalFrame from "../Create/CreateModalFrame.container";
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
      width={546}
      presentation="bottomSheet"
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
        size="small"
        title={copy.title}
        description={copy.description}
        titleId={titleId}
      >
        {saveFailed ? (
          <div className="px-[var(--field-text-inset,0px)]">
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
          </div>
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

      <div className="flex shrink-0 items-center justify-end gap-2 border-t border-solid border-[var(--color-border-default-secondary)] px-5 py-4 md:px-3">
        <Button
          type="button"
          buttonType="outline"
          palette="default"
          size="small"
          disabled={saveBusy}
          onClick={onClose}
        >
          {copy.cancel}
        </Button>
        <Button
          type="button"
          buttonType="filled"
          palette="default"
          size="small"
          disabled={saveBusy}
          onClick={onSave}
        >
          {copy.save}
        </Button>
      </div>
    </CreateModalFrame>
  );
});

RecordAgreementView.displayName = "RecordAgreementView";
