"use client";

/**
 * Figma: Overlay / Modal / Record Agreement (26067:182969)
 * https://www.figma.com/design/agv0VBLiBlcnSAaiAORgPR/Community-Rule-System?node-id=26067-182969
 */
import { memo, useId, useRef } from "react";
import { useMessages } from "../../../contexts/MessagesContext";
import { useCreateModalA11y } from "../Create/useCreateModalA11y";
import { RecordAgreementView } from "./RecordAgreement.view";
import type { RecordAgreementProps } from "./RecordAgreement.types";

const RecordAgreementContainer = memo<RecordAgreementProps>((props) => {
  const {
    isOpen,
    onClose,
    dateValue,
    howValue,
    onDateChange,
    onHowChange,
    onSave,
    saveBusy,
    saveFailed,
    className = "",
    backdropVariant = "blurredYellow",
  } = props;
  const dialogRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const copy = useMessages().modals.recordAgreement;

  useCreateModalA11y(isOpen, onClose, dialogRef);

  return (
    <RecordAgreementView
      isOpen={isOpen}
      onClose={onClose}
      className={className}
      backdropVariant={backdropVariant}
      dialogRef={dialogRef}
      overlayRef={overlayRef}
      titleId={titleId}
      copy={copy}
      dateValue={dateValue}
      howValue={howValue}
      onDateChange={onDateChange}
      onHowChange={onHowChange}
      onSave={onSave}
      saveBusy={saveBusy}
      saveFailed={saveFailed}
    />
  );
});

RecordAgreementContainer.displayName = "RecordAgreement";

export default RecordAgreementContainer;
