"use client";

/**
 * Figma: Overlay / Modal / Record Agreement (26067:182969)
 * https://www.figma.com/design/agv0VBLiBlcnSAaiAORgPR/Community-Rule-System?node-id=26067-182969
 */
import { memo, useCallback, useId, useRef, useState } from "react";
import { useMessages } from "../../../contexts/MessagesContext";
import { useAskBeforeClosing } from "../../../hooks/useAskBeforeClosing";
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
    nothingToSave,
    className = "",
  } = props;
  const dialogRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const copy = useMessages().modals.recordAgreement;

  const [opened, setOpened] = useState<{ date: string; how: string } | null>(
    null,
  );
  if (isOpen && !opened) setOpened({ date: dateValue, how: howValue });
  if (!isOpen && opened) setOpened(null);

  const changed =
    opened != null && (dateValue !== opened.date || howValue !== opened.how);
  const { requestClose, confirmDialog } = useAskBeforeClosing(changed, onClose);
  const close = useCallback(() => {
    if (!saveBusy) void requestClose();
  }, [requestClose, saveBusy]);

  useCreateModalA11y(isOpen, close, dialogRef);

  return (
    <>
      <RecordAgreementView
        isOpen={isOpen}
        onClose={close}
        className={className}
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
        error={
          nothingToSave
            ? copy.nothingToSave
            : saveFailed
              ? copy.saveFailed
              : null
        }
      />
      {confirmDialog}
    </>
  );
});

RecordAgreementContainer.displayName = "RecordAgreement";

export default RecordAgreementContainer;
