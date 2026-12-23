"use client";

import { memo } from "react";
import Button from "../../buttons/Button";
import TextInput from "../../controls/TextInput";
import Alert from "../Alert";
import { CreateModalFrameView } from "../Create/CreateModalFrame.view";
import ModalHeader from "../ModalHeader";
import ContentLockup from "../../type/ContentLockup";
import type { RecordAgreementViewProps } from "./RecordAgreement.types";

export const RecordAgreementView = memo(function RecordAgreementView({
  isOpen,
  onClose,
  className,
  backdropVariant,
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
    <CreateModalFrameView
      isOpen={isOpen}
      onOverlayClick={onClose}
      backdropVariant={backdropVariant}
      presentation="sheet"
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

      <div className="shrink-0 bg-[var(--color-surface-default-primary)] px-6">
        <ContentLockup
          title={copy.title}
          description={copy.description}
          variant="modal"
          alignment="left"
          titleId={titleId}
        />
      </div>

      <div className="scrollbar-design min-h-0 flex-1 overflow-x-clip overflow-y-auto">
        <div className="flex flex-col gap-3 px-6 pb-6 pt-6">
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
            hasFormHeader
            showHelpIcon={false}
            label={copy.dateLabel}
            placeholder={copy.datePlaceholder}
            value={dateValue}
            disabled={saveBusy}
            onChange={(e) => onDateChange(e.target.value)}
          />
          <TextInput
            hasFormHeader
            showHelpIcon={false}
            label={copy.howLabel}
            placeholder={copy.howPlaceholder}
            value={howValue}
            disabled={saveBusy}
            onChange={(e) => onHowChange(e.target.value)}
          />
        </div>
      </div>

      <div className="flex shrink-0 items-center justify-end gap-2 border-t border-solid border-[var(--color-border-default-secondary)] bg-[var(--color-surface-default-primary)] px-6 py-4">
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
    </CreateModalFrameView>
  );
});

RecordAgreementView.displayName = "RecordAgreementView";
