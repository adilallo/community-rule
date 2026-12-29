"use client";

/**
 * Figma: Overlay / Modal / Delete Account (24985:1959)
 * https://www.figma.com/design/agv0VBLiBlcnSAaiAORgPR/Community-Rule-System?node-id=24985-1959
 */
import { memo, useEffect, useId, useRef, useState } from "react";
import { useMessages } from "../../../contexts/MessagesContext";
import { useCreateModalA11y } from "../Create/useCreateModalA11y";
import { DeleteAccountView } from "./DeleteAccount.view";
import type { DeleteAccountProps } from "./DeleteAccount.types";

const DeleteAccountContainer = memo<DeleteAccountProps>((props) => {
  const {
    isOpen,
    onClose,
    onConfirm,
    busy = false,
    error = null,
    rules,
    listStatus,
    onRetryList,
    onExportPdf,
    onExportMarkdown,
    className = "",
  } = props;
  const dialogRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const listStatusRef = useRef<HTMLParagraphElement>(null);
  const titleId = useId();
  const rulesHeadingId = useId();
  const messages = useMessages();
  const copy = messages.modals.deleteAccount;
  const description =
    listStatus === "ready" && rules.length === 0
      ? copy.descriptionNoRules
      : rules.some((rule) => rule.hasInvitedPeople)
        ? copy.descriptionInvited
        : copy.description;
  const [understood, setUnderstood] = useState(false);

  useCreateModalA11y(isOpen, onClose, dialogRef);

  useEffect(() => {
    if (!isOpen) setUnderstood(false);
  }, [isOpen]);

  const handleRetryList = () => {
    // "Try again" goes away while the list loads, and would take the focus with it.
    listStatusRef.current?.focus();
    onRetryList();
  };

  return (
    <DeleteAccountView
      isOpen={isOpen}
      onClose={onClose}
      onConfirm={onConfirm}
      busy={busy}
      error={error}
      rules={rules}
      listStatus={listStatus}
      onRetryList={handleRetryList}
      listStatusRef={listStatusRef}
      onExportPdf={onExportPdf}
      onExportMarkdown={onExportMarkdown}
      className={className}
      dialogRef={dialogRef}
      overlayRef={overlayRef}
      titleId={titleId}
      rulesHeadingId={rulesHeadingId}
      copy={copy}
      description={description}
      workingText={messages.common.buttons.deleting}
      understood={understood}
      onUnderstoodChange={setUnderstood}
    />
  );
});

DeleteAccountContainer.displayName = "DeleteAccount";

export default DeleteAccountContainer;
