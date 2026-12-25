"use client";

import { memo } from "react";
import Avatar from "../../asset/Avatar";
import Icon from "../../asset/icon";
import Button from "../../buttons/Button";
import Checkbox from "../../controls/Checkbox";
import CreateModalBody from "../Create/CreateModalBody.container";
import CreateModalFrame from "../Create/CreateModalFrame.container";
import ModalFooter from "../ModalFooter";
import ModalHeader from "../ModalHeader";
import { communityInviteInitials } from "../../../../lib/create/ruleInviteCardMeta";
import type { DeleteAccountViewProps } from "./DeleteAccount.types";

/** A function, so a "$&" in a Rule's title is not read as a replacement pattern. */
function fillTitle(template: string, title: string): string {
  return template.replace(/\{\{title\}\}/g, () => title);
}

export const DeleteAccountView = memo(function DeleteAccountView({
  isOpen,
  onClose,
  onConfirm,
  busy,
  error,
  rules,
  listStatus,
  onRetryList,
  listStatusRef,
  onExportPdf,
  onExportMarkdown,
  className,
  dialogRef,
  overlayRef,
  titleId,
  rulesHeadingId,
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
        description={
          listStatus === "ready" && rules.length === 0
            ? copy.descriptionNoRules
            : copy.description
        }
        titleId={titleId}
      >
        {/* Always here: a status that mounts with its words is not announced. */}
        <div
          className={
            listStatus === "ready"
              ? "sr-only"
              : "flex flex-wrap items-center gap-3"
          }
        >
          <p
            ref={listStatusRef}
            role="status"
            tabIndex={-1}
            className={`min-w-0 text-small-paragraph outline-none ${
              listStatus === "failed"
                ? "text-[var(--color-content-default-negative-primary)]"
                : "text-[var(--color-content-default-secondary)]"
            }`}
          >
            {listStatus === "loading" ? copy.listLoading : null}
            {listStatus === "failed" ? copy.listFailed : null}
          </p>
          {listStatus === "failed" ? (
            <Button
              type="button"
              buttonType="outline"
              palette="default"
              size="small"
              onClick={onRetryList}
            >
              {copy.listRetry}
            </Button>
          ) : null}
        </div>
        {rules.length > 0 ? (
          <div className="flex flex-col gap-3">
            <p
              id={rulesHeadingId}
              className="w-full text-small-label text-[var(--color-content-default-secondary)]"
            >
              {copy.yourRules}
            </p>
            <ul
              aria-labelledby={rulesHeadingId}
              className="flex w-full flex-col gap-2"
            >
              {rules.map((rule) => (
                <li
                  key={rule.id}
                  className="flex w-full items-center gap-3 rounded-[12px] bg-[var(--color-surface-default-secondary)] px-3 py-[7px]"
                >
                  <Avatar
                    alt=""
                    initials={communityInviteInitials(rule.title)}
                    size="small"
                    shape="circle"
                    variant="filled"
                  />
                  <div className="flex min-w-0 flex-1 flex-wrap items-start gap-x-3 gap-y-2 pb-[5px]">
                    {/* Under this width words break apart, so the buttons go below. */}
                    <div className="flex min-w-[104px] flex-1 flex-col gap-0.5 pt-[5px]">
                      <p className="text-small-label text-[var(--color-content-default-primary)] wrap-anywhere">
                        {rule.title}
                      </p>
                      <p className="text-x-small-paragraph text-[var(--color-content-default-secondary)]">
                        {rule.status}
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
                        ariaLabel={fillTitle(copy.exportPdfNamed, rule.title)}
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
                        ariaLabel={fillTitle(
                          copy.exportMarkdownNamed,
                          rule.title,
                        )}
                        onClick={() => onExportMarkdown(rule.id)}
                      >
                        {copy.exportMarkdown}
                      </Button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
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
        nextButtonDisabled={busy || !understood || listStatus !== "ready"}
        error={error ?? null}
        errorPlace="beside"
        onCancel={onClose}
        onNext={onConfirm}
      />
    </CreateModalFrame>
  );
});

DeleteAccountView.displayName = "DeleteAccountView";
