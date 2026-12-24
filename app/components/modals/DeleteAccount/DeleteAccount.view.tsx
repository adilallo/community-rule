"use client";

import { memo } from "react";
import Avatar from "../../asset/Avatar";
import Icon from "../../asset/icon";
import Button from "../../buttons/Button";
import Checkbox from "../../controls/Checkbox";
import Alert from "../Alert";
import CreateModalBody from "../Create/CreateModalBody.container";
import CreateModalFrame from "../Create/CreateModalFrame.container";
import ModalFooter from "../ModalFooter";
import ModalHeader from "../ModalHeader";
import { communityInviteInitials } from "../../../../lib/create/ruleInviteCardMeta";
import type { DeleteAccountViewProps } from "./DeleteAccount.types";

export const DeleteAccountView = memo(function DeleteAccountView({
  isOpen,
  onClose,
  onConfirm,
  busy,
  error,
  rules,
  onExportPdf,
  onExportMarkdown,
  className,
  dialogRef,
  overlayRef,
  titleId,
  copy,
  understood,
  onUnderstoodChange,
}: DeleteAccountViewProps) {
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
        {error ? (
          <Alert
            type="banner"
            status="danger"
            size="s"
            title={error}
            hasBodyText={false}
            hasLeadingIcon
            hasTrailingIcon={false}
            className="w-full"
          />
        ) : null}
        <div className="flex flex-col gap-2">
          <p className="w-full text-small-label text-[var(--color-content-default-secondary)]">
            {copy.yourRules}
          </p>
          {rules.map((rule) => (
            <div
              key={rule.id}
              className="flex w-full flex-wrap items-center gap-3 rounded-[12px] bg-[var(--color-surface-default-secondary)] p-3 md:flex-nowrap"
            >
              <div className="flex min-w-0 flex-auto items-center gap-3">
                <Avatar
                  alt=""
                  initials={communityInviteInitials(rule.title)}
                  size="large"
                  shape="circle"
                  variant="filled"
                />
                <p className="min-w-0 flex-1 text-small-label text-[var(--color-content-default-primary)] break-words md:truncate">
                  {rule.title}
                </p>
              </div>
              <div className="flex shrink-0 items-start gap-2">
                <Button
                  type="button"
                  buttonType="outline"
                  palette="default"
                  size="small"
                  disabled={busy}
                  leadingIcon={<Icon name="picture_as_pdf" size={14} />}
                  onClick={() => onExportPdf(rule.id)}
                >
                  {copy.exportPdf}
                </Button>
                <Button
                  type="button"
                  buttonType="outline"
                  palette="default"
                  size="small"
                  disabled={busy}
                  leadingIcon={<Icon name="markdown_copy" size={14} />}
                  onClick={() => onExportMarkdown(rule.id)}
                >
                  {copy.exportMarkdown}
                </Button>
              </div>
            </div>
          ))}
        </div>
        <Checkbox
          checked={understood}
          disabled={busy}
          label={copy.confirmLabel}
          onChange={(data) => onUnderstoodChange(data.checked)}
        />
      </CreateModalBody>

      <ModalFooter
        showCancelButton
        showNextButton
        danger
        cancelButtonText={copy.cancel}
        nextButtonText={copy.confirm}
        nextButtonDisabled={busy || !understood}
        onCancel={onClose}
        onNext={onConfirm}
      />
    </CreateModalFrame>
  );
});

DeleteAccountView.displayName = "DeleteAccountView";
