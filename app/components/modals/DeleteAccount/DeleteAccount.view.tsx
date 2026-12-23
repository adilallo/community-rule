"use client";

import { memo } from "react";
import Avatar from "../../asset/Avatar";
import Icon from "../../asset/icon";
import Button from "../../buttons/Button";
import Checkbox from "../../controls/Checkbox";
import Alert from "../Alert";
import { CreateModalFrameView } from "../Create/CreateModalFrame.view";
import ModalHeader from "../ModalHeader";
import ContentLockup from "../../type/ContentLockup";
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
  backdropVariant,
  dialogRef,
  overlayRef,
  titleId,
  copy,
  understood,
  onUnderstoodChange,
}: DeleteAccountViewProps) {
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

      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-x-clip overflow-y-auto px-6 pb-6 pt-6">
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
        <p className="w-full text-small-label text-[var(--color-content-default-secondary)]">
          {copy.yourRules}
        </p>
        {rules.map((rule) => (
          <div
            key={rule.id}
            className="flex w-full items-center gap-3 overflow-hidden rounded-[12px] bg-[var(--color-surface-default-secondary)] p-3"
          >
            <Avatar
              alt=""
              initials={communityInviteInitials(rule.title)}
              size="large"
              shape="circle"
              variant="filled"
            />
            <p className="min-w-0 flex-1 truncate text-small-label text-[var(--color-content-default-primary)]">
              {rule.title}
            </p>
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
        <Checkbox
          checked={understood}
          disabled={busy}
          label={copy.confirmLabel}
          onChange={(data) => onUnderstoodChange(data.checked)}
        />
      </div>

      <div className="flex shrink-0 items-center justify-end gap-2 border-t border-solid border-[var(--color-border-default-secondary)] bg-[var(--color-surface-default-primary)] px-6 py-4">
        <Button
          type="button"
          buttonType="outline"
          palette="default"
          size="small"
          onClick={onClose}
        >
          {copy.cancel}
        </Button>
        <Button
          type="button"
          buttonType="outline"
          palette="default"
          size="small"
          danger
          disabled={busy || !understood}
          onClick={onConfirm}
        >
          {copy.confirm}
        </Button>
      </div>
    </CreateModalFrameView>
  );
});

DeleteAccountView.displayName = "DeleteAccountView";
