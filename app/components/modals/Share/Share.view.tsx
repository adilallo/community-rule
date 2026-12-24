"use client";

import Image from "next/image";
import { memo, type ReactNode } from "react";
import {
  getAssetPath,
  shareIconPath,
  type ShareIconName,
} from "../../../../lib/assetUtils";
import Avatar from "../../asset/Avatar";
import Button from "../../buttons/Button";
import Checkbox from "../../controls/Checkbox";
import SelectInput from "../../controls/SelectInput";
import TextInput from "../../controls/TextInput";
import Alert from "../Alert";
import { CreateModalBody } from "../Create/CreateModalBody.view";
import CreateModalFrame from "../Create/CreateModalFrame.container";
import ModalHeader from "../ModalHeader";
import type { SharePerson } from "../../../../lib/ruleShareTypes";
import type { ShareViewProps } from "./Share.types";

function ShareGlyph(props: { name: ShareIconName; size?: number }) {
  const size = props.size ?? 24;
  return (
    <Image
      src={getAssetPath(shareIconPath(props.name))}
      alt=""
      width={size}
      height={size}
      className="forced-mark shrink-0"
      unoptimized
      aria-hidden
    />
  );
}

function ShareLinkField(props: { label: string; value: string; hint: string }) {
  return (
    <div className="flex w-full flex-col items-start gap-2">
      <label className="sr-only">{props.label}</label>
      <input
        readOnly
        value={props.value}
        aria-label={props.label}
        className="h-[44px] w-full rounded-[8px] border border-solid border-[var(--color-border-default-control)] bg-[var(--color-surface-default-secondary)] px-3 py-2.5 text-[16px] font-medium leading-[20px] text-[var(--color-content-default-primary)] outline-none focus-visible:shadow-[var(--shadow-focus-default)]"
      />
      <p className="w-full px-[var(--field-text-inset,0px)] text-x-small-paragraph text-[var(--color-content-default-tertiary)]">
        {props.hint}
      </p>
    </div>
  );
}

function PersonRow(props: {
  initials: string;
  title: string;
  subtitle?: string;
  roleLabel: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex w-full shrink-0 items-center gap-3 overflow-hidden px-[var(--field-text-inset,0px)]">
      <Avatar
        alt=""
        initials={props.initials}
        size="medium"
        shape="circle"
        variant="filled"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 overflow-hidden">
        <p className="whitespace-normal break-all text-small-label text-[var(--color-content-default-primary)]">
          {props.title}
        </p>
        {props.subtitle ? (
          <p className="whitespace-normal break-all text-x-small-paragraph text-[var(--color-content-default-tertiary)]">
            {props.subtitle}
          </p>
        ) : null}
      </div>
      <p className="shrink-0 text-x-small-paragraph text-[var(--color-content-default-tertiary)]">
        {props.roleLabel}
      </p>
      {props.action}
    </div>
  );
}

function ReaderRow({
  reader,
  roleLabel,
  removeLabel,
  onRemove,
  disabled,
}: {
  reader: SharePerson;
  roleLabel: string;
  removeLabel: string;
  onRemove: () => void;
  disabled: boolean;
}) {
  return (
    <PersonRow
      initials={reader.initials}
      title={reader.email}
      roleLabel={roleLabel}
      action={
        <Button
          type="button"
          buttonType="ghost"
          palette="default"
          size="xsmall"
          disabled={disabled}
          onClick={onRemove}
        >
          {removeLabel}
        </Button>
      }
    />
  );
}

export const ShareView = memo(function ShareView({
  isOpen,
  onClose,
  className,
  dialogRef,
  overlayRef,
  titleId,
  copy,
  communityName,
  inviteValue,
  onInviteValueChange,
  onInvite,
  inviteBusy,
  inviteError,
  ownerEmail,
  ownerInitials,
  shownReaders,
  overflowLabel,
  selectValue,
  onSelectValue,
  showLinkField,
  shareUrlDisplay,
  onTurnOffLink,
  showConfirm,
  communityAgreed,
  onCommunityAgreedChange,
  onTurnOnLink,
  turnOnDisabled,
  turnOnBusy,
  showError,
  showSaveError,
  copyEnabled,
  showCopyLink,
  linkCopied,
  onCopyLink,
  controlsDisabled,
  isLoading,
  showLoadError,
  onRetryLoad,
  onRemoveReader,
  removingReader,
  onCancelRemove,
  onConfirmRemove,
  removeBusy,
  showRemoveError,
}: ShareViewProps) {
  const linkOn = selectValue === "shared_by_link";
  const confirmRemove = removingReader != null;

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
        header={
          <div
            data-figma-node="24972-2094"
            className="flex flex-col gap-1 px-5 py-6 md:px-6"
          >
            <h1
              id={titleId}
              className={`w-full font-bricolage-grotesque text-x-small-heading text-[var(--color-content-default-primary)] ${
                confirmRemove ? "break-all" : "truncate"
              }`}
            >
              {confirmRemove
                ? copy.removeTitle.replace("{email}", removingReader.email)
                : copy.title}
            </h1>
            <p
              className={`w-full text-small-paragraph text-[var(--color-content-default-tertiary)] ${
                confirmRemove ? "" : "truncate"
              }`}
            >
              {confirmRemove
                ? copy.removeBody
                : isLoading
                  ? copy.loading
                  : communityName}
            </p>
          </div>
        }
      >
        {confirmRemove ? (
          showRemoveError ? (
            <div className="px-[var(--field-text-inset,0px)]">
              <Alert
                type="banner"
                status="danger"
                size="s"
                title={copy.removeFailedTitle}
                description={copy.removeFailedDescription}
                hasLeadingIcon
                hasBodyText
                hasTrailingIcon={false}
                className="w-full"
              />
            </div>
          ) : null
        ) : (
          <div className="flex flex-1 flex-col gap-5">
            {showLoadError ? (
              <Alert
                type="banner"
                status="danger"
                size="s"
                title={copy.loadErrorTitle}
                description={copy.loadErrorDescription}
                hasLeadingIcon
                hasBodyText
                hasTrailingIcon={false}
                className="w-full"
              />
            ) : null}
            <div className="flex w-full items-center gap-2">
              <div className="min-w-0 flex-1">
                <TextInput
                  type="email"
                  inputSize="medium"
                  hasFormHeader={false}
                  hasHelpIcon={false}
                  label={copy.addPeoplePlaceholder}
                  placeholder={copy.addPeoplePlaceholder}
                  value={inviteValue}
                  error={Boolean(inviteError)}
                  disabled={inviteBusy || controlsDisabled}
                  autoComplete="off"
                  onChange={(e) => onInviteValueChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      onInvite();
                    }
                  }}
                />
              </div>
              <Button
                type="button"
                buttonType="outline"
                palette="default"
                size="small"
                disabled={inviteBusy || controlsDisabled}
                onClick={onInvite}
              >
                {copy.invite}
              </Button>
            </div>
            {inviteError ? (
              <p className="-mt-3 px-[var(--field-text-inset,0px)] text-x-small-paragraph text-[var(--color-content-default-negative-primary)]">
                {inviteError}
              </p>
            ) : null}

            {!isLoading ? (
              <div className="flex w-full shrink-0 flex-col items-start gap-3">
                <p
                  id={`${titleId}-people`}
                  className="w-full px-[var(--field-text-inset,0px)] text-small-label text-[var(--color-content-default-secondary)]"
                >
                  {copy.peopleWithAccess}
                </p>
                <ul
                  aria-labelledby={`${titleId}-people`}
                  className="flex w-full flex-col items-start gap-3"
                >
                  <li className="w-full">
                    <PersonRow
                      initials={ownerInitials}
                      title={copy.you}
                      subtitle={ownerEmail}
                      roleLabel={copy.holdsThePen}
                    />
                  </li>
                  {shownReaders.map((reader) => (
                    <li key={reader.id ?? reader.email} className="w-full">
                      <ReaderRow
                        reader={reader}
                        roleLabel={copy.canRead}
                        removeLabel={copy.remove}
                        disabled={controlsDisabled}
                        onRemove={() => onRemoveReader(reader)}
                      />
                    </li>
                  ))}
                </ul>
                {overflowLabel ? (
                  <p className="w-full px-[var(--field-text-inset,0px)] text-x-small-paragraph text-[var(--color-content-default-tertiary)]">
                    {overflowLabel}
                  </p>
                ) : null}
              </div>
            ) : (
              <p role="status" className="sr-only">
                {copy.loading}
              </p>
            )}

            <div className="flex w-full flex-col items-start gap-2 overflow-visible">
              {!isLoading ? (
                <>
                  <p
                    id={`${titleId}-who-can-read`}
                    className="w-full px-[var(--field-text-inset,0px)] text-small-label text-[var(--color-content-default-secondary)]"
                  >
                    {copy.whoCanRead}
                  </p>
                  <div className="flex w-full items-center gap-3 pl-[var(--field-text-inset,0px)]">
                    <ShareGlyph name={linkOn ? "language" : "lock"} />
                    <div className="min-w-0 flex-1">
                      <SelectInput
                        labelledBy={`${titleId}-who-can-read`}
                        listboxAriaLabel={copy.whoCanRead}
                        value={selectValue}
                        disabled={controlsDisabled}
                        onChange={(data) => onSelectValue(data.target.value)}
                        options={[
                          { value: "private", label: copy.inviteOnly },
                          {
                            value: "shared_by_link",
                            label: copy.anyoneWithLink,
                          },
                        ]}
                      />
                    </div>
                  </div>
                  {!showConfirm && !showError ? (
                    <p className="w-full px-[var(--field-text-inset,0px)] text-small-paragraph text-[var(--color-content-default-tertiary)]">
                      {linkOn ? copy.anyoneWithLinkHint : copy.inviteOnlyHint}
                    </p>
                  ) : null}
                </>
              ) : null}
              {showSaveError ? (
                <Alert
                  type="banner"
                  status="danger"
                  size="s"
                  title={copy.saveErrorTitle}
                  description={copy.saveErrorDescription}
                  hasLeadingIcon
                  hasBodyText
                  hasTrailingIcon={false}
                  className="w-full"
                />
              ) : null}
            </div>

            {showLinkField ? (
              <div className="flex w-full flex-col items-start gap-3">
                <ShareLinkField
                  label={copy.anyoneWithLink}
                  value={shareUrlDisplay}
                  hint={copy.linkHint}
                />
                <Button
                  type="button"
                  buttonType="ghost"
                  palette="default"
                  size="small"
                  onClick={onTurnOffLink}
                >
                  {copy.turnOffLink}
                </Button>
              </div>
            ) : null}

            {showConfirm || showError ? (
              <div className="flex w-full flex-col items-start gap-4 overflow-hidden rounded-[8px] bg-[var(--color-surface-default-secondary)] p-4">
                {showError ? (
                  <Alert
                    type="banner"
                    status="danger"
                    size="s"
                    title={copy.errorTitle}
                    description={copy.errorDescription}
                    hasLeadingIcon
                    hasBodyText
                    hasTrailingIcon={false}
                    className="w-full"
                  />
                ) : null}
                <p className="w-full text-small-paragraph text-[var(--color-content-default-primary)]">
                  {copy.confirmBody}
                </p>
                <Checkbox
                  checked={communityAgreed}
                  label={copy.communityAgreed}
                  className="!gap-3 [&>span.min-w-0>span]:font-medium [&>span.min-w-0>span]:!leading-[18px]"
                  onChange={(data) => onCommunityAgreedChange(data.checked)}
                />
                <Button
                  type="button"
                  buttonType="filled"
                  palette="default"
                  size="small"
                  disabled={turnOnDisabled || turnOnBusy}
                  onClick={onTurnOnLink}
                >
                  {copy.turnOnLink}
                </Button>
              </div>
            ) : null}

            {linkCopied ? (
              <Alert
                type="toast"
                status="positive"
                size="s"
                title={copy.copiedLive}
                hasLeadingIcon
                hasBodyText={false}
                hasTrailingIcon={false}
                className="w-full max-md:mt-auto max-md:box-content max-md:h-[60px]"
              />
            ) : null}
          </div>
        )}
      </CreateModalBody>

      <div
        className={`flex shrink-0 items-center border-t border-solid border-[var(--color-border-default-secondary)] px-5 py-4 md:px-3 ${
          confirmRemove
            ? "justify-end gap-2"
            : showCopyLink
              ? "justify-between"
              : "justify-start"
        }`}
      >
        {confirmRemove ? (
          <>
            <Button
              type="button"
              buttonType="outline"
              palette="default"
              size="small"
              disabled={removeBusy}
              onClick={onCancelRemove}
            >
              {copy.removeCancel}
            </Button>
            <Button
              type="button"
              buttonType="outline"
              palette="default"
              size="small"
              danger
              disabled={removeBusy}
              onClick={onConfirmRemove}
            >
              {copy.remove}
            </Button>
          </>
        ) : (
          <>
            {showCopyLink ? (
              <Button
                type="button"
                buttonType="outline"
                palette="default"
                size="small"
                disabled={!copyEnabled}
                aria-pressed={linkCopied || undefined}
                leadingIcon={
                  <ShareGlyph name={linkCopied ? "check" : "link"} size={14} />
                }
                onClick={onCopyLink}
              >
                {linkCopied ? copy.copied : copy.copyLink}
              </Button>
            ) : null}
            <div className="flex items-center gap-2">
              {showLoadError ? (
                <Button
                  type="button"
                  buttonType="outline"
                  palette="default"
                  size="small"
                  onClick={onRetryLoad}
                >
                  {copy.retry}
                </Button>
              ) : null}
              <Button
                type="button"
                buttonType="filled"
                palette="default"
                size="small"
                onClick={onClose}
              >
                {copy.done}
              </Button>
            </div>
          </>
        )}
      </div>
    </CreateModalFrame>
  );
});

ShareView.displayName = "ShareView";
