"use client";

import { memo } from "react";
import Avatar from "../../asset/Avatar";
import Icon from "../../asset/icon";
import Button from "../../buttons/Button";
import Checkbox from "../../controls/Checkbox";
import Alert from "../Alert";
import { CreateModalBody } from "../Create/CreateModalBody.view";
import CreateModalFrame from "../Create/CreateModalFrame.container";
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
      width={546}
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
        {error ? (
          <div className="px-[var(--field-text-inset,0px)]">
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
          </div>
        ) : null}
        <p className="w-full px-[var(--field-text-inset,0px)] text-small-label text-[var(--color-content-default-secondary)]">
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
        <div className="px-[var(--field-text-inset,0px)]">
          <Checkbox
            checked={understood}
            disabled={busy}
            label={copy.confirmLabel}
            onChange={(data) => onUnderstoodChange(data.checked)}
          />
        </div>
      </CreateModalBody>

      <div className="flex shrink-0 items-center justify-end gap-2 border-t border-solid border-[var(--color-border-default-secondary)] px-5 py-4 md:px-3">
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
    </CreateModalFrame>
  );
});

DeleteAccountView.displayName = "DeleteAccountView";
