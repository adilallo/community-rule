"use client";

import { memo, type ReactNode } from "react";
import Avatar from "../../asset/Avatar";
import Button from "../../buttons/Button";
import Checkbox from "../../controls/Checkbox";
import SelectInput from "../../controls/SelectInput";
import TextInput from "../../controls/TextInput";
import CreateModalBody from "../Create/CreateModalBody.container";
import CreateModalFrame from "../Create/CreateModalFrame.container";
import ModalFooter from "../ModalFooter";
import ModalHeader from "../ModalHeader";
import type { SharePerson } from "../../../../lib/ruleShareTypes";
import {
  CopyLinkButton,
  FAILURE_WORDS,
  HintOrFailure,
  ShareGlyph,
} from "./ShareParts";
import type { ShareCopy, ShareViewProps } from "./Share.types";

// The shared off label is too dark to read on a dialog's black surface.
const OFF_LABEL = "disabled:text-[var(--color-content-default-tertiary)]!";

function PersonRow(props: {
  initials: string;
  title: string;
  subtitle?: string;
  roleLabel: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex w-full shrink-0 items-center gap-3">
      <Avatar
        alt=""
        initials={props.initials}
        size="medium"
        shape="circle"
        variant="filled"
      />
      <div className="flex min-w-0 flex-1 items-baseline gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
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
    </div>
  );
}

function ReaderRow({
  reader,
  roleLabel,
  removeLabel,
  removeId,
  onRemove,
  disabled,
}: {
  reader: SharePerson;
  roleLabel: string;
  removeLabel: string;
  /** Finds this button again when the question is cancelled. */
  removeId: string;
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
          id={removeId}
          type="button"
          buttonType="ghost"
          palette="default"
          size="small"
          disabled={disabled}
          className="-mr-[var(--space-250)]"
          onClick={onRemove}
        >
          {removeLabel}
        </Button>
      }
    />
  );
}

function PeopleList(props: {
  labelledBy: string;
  titleId: string;
  copy: ShareCopy;
  ownerEmail: string;
  ownerInitials: string;
  readers: SharePerson[];
  justInvited: string[];
  disabled: boolean;
  onRemoveReader: (_reader: SharePerson) => void;
}) {
  const { copy } = props;
  const roleLabel = (reader: SharePerson) => {
    if (props.justInvited.includes(reader.email)) return copy.inviteSent;
    if (reader.invite === "unsent") return copy.inviteUnsent;
    if (reader.invite === "sending") return copy.inviteSending;
    return copy.canRead;
  };
  return (
    <ul
      aria-labelledby={props.labelledBy}
      className="flex w-full flex-col items-start gap-3"
    >
      <li className="w-full">
        <PersonRow
          initials={props.ownerInitials}
          title={copy.you}
          subtitle={props.ownerEmail}
          roleLabel={copy.canEdit}
        />
      </li>
      {props.readers.map((reader) => (
        <li key={reader.id ?? reader.email} className="w-full">
          <ReaderRow
            reader={reader}
            roleLabel={roleLabel(reader)}
            removeLabel={copy.remove}
            removeId={`${props.titleId}-remove-${reader.email}`}
            disabled={props.disabled}
            onRemove={() => props.onRemoveReader(reader)}
          />
        </li>
      ))}
    </ul>
  );
}

export const ShareView = memo(function ShareView({
  isOpen,
  onClose,
  part,
  className,
  dialogRef,
  overlayRef,
  titleId,
  copy,
  communityName,
  inviteFieldRef,
  inviteLabel,
  inviteValue,
  onInviteValueChange,
  onInvitePaste,
  onInvite,
  inviteBusy,
  inviteMessage,
  justInvited,
  ownerEmail,
  ownerInitials,
  readers,
  shownReaders,
  overflowLabel,
  onOpenEveryone,
  onCloseEveryone,
  selectValue,
  onSelectValue,
  showLinkField,
  showTurnOffLink,
  shareUrlDisplay,
  onTurnOffLink,
  onKeepLink,
  onConfirmTurnOff,
  turnOffBusy,
  showConfirm,
  communityAgreed,
  onCommunityAgreedChange,
  onTurnOnLink,
  turnOnBusy,
  turnOnError,
  showSaveError,
  linkCopied,
  copyFailed,
  onCopyLink,
  controlsDisabled,
  isLoading,
  showLoadError,
  showRetryLoad,
  onRetryLoad,
  onRemoveReader,
  removingReader,
  onCancelRemove,
  onConfirmRemove,
  removeBusy,
  showRemoveError,
}: ShareViewProps) {
  const linkOn = selectValue === "shared_by_link";
  // One filled button at a time: Copy link, Turn on link and Try again come first.
  const doneIsMain = !linkOn && !showRetryLoad;
  const inviteMessageId = `${titleId}-invite-message`;
  const copyFailedId = `${titleId}-copy-failed`;
  const turnOnErrorId = `${titleId}-turn-on-error`;
  const people = {
    titleId,
    copy,
    ownerEmail,
    ownerInitials,
    justInvited,
    disabled: controlsDisabled,
    onRemoveReader,
  };
  const { heading, line } = {
    share: {
      heading: copy.title,
      line: isLoading ? copy.loading : communityName,
    },
    everyone: { heading: copy.everyoneTitle, line: communityName },
    remove: {
      heading: copy.removeTitle.replace("{email}", removingReader?.email ?? ""),
      line: copy.removeBody,
    },
    turnOff: { heading: copy.turnOffTitle, line: copy.turnOffBody },
  }[part];
  const isQuestion = part === "remove" || part === "turnOff";

  return (
    <CreateModalFrame
      isOpen={isOpen}
      onOverlayClick={part === "everyone" ? onCloseEveryone : onClose}
      className={className}
      ariaLabel={copy.title}
      ariaLabelledBy={titleId}
      overlayRef={overlayRef}
      dialogRef={dialogRef}
    >
      <ModalHeader
        onClose={onClose}
        onBack={part === "everyone" ? onCloseEveryone : undefined}
        backAriaLabel={copy.everyoneBackAriaLabel}
        showMoreOptionsButton={false}
        closeButtonAriaLabel={copy.closeDialogAriaLabel}
      />

      <CreateModalBody
        header={
          <div data-figma-node="24972-2094" className="flex flex-col gap-2">
            <h1
              id={titleId}
              className={`w-full font-bricolage-grotesque text-medium-heading text-[var(--color-content-default-primary)] ${
                {
                  remove: "break-all",
                  share: "truncate",
                  everyone: "",
                  turnOff: "",
                }[part]
              }`}
            >
              {heading}
            </h1>
            <p
              className={`w-full text-medium-paragraph text-[var(--color-content-default-tertiary)] ${
                isQuestion ? "" : "truncate"
              }`}
            >
              {line}
            </p>
          </div>
        }
      >
        {part === "everyone" ? (
          <PeopleList {...people} labelledBy={titleId} readers={readers} />
        ) : null}
        {part === "share" ? (
          <>
            <div className="w-full">
              <div className="flex w-full items-start gap-2">
                <div className="min-w-0 flex-1" onPasteCapture={onInvitePaste}>
                  <TextInput
                    ref={inviteFieldRef}
                    type="email"
                    inputSize="medium"
                    className="min-h-11"
                    hasFormHeader={false}
                    hasHelpIcon={false}
                    label={copy.addPeoplePlaceholder}
                    placeholder={copy.addPeoplePlaceholder}
                    value={inviteValue}
                    error={inviteMessage?.kind === "field"}
                    aria-describedby={
                      inviteMessage ? inviteMessageId : undefined
                    }
                    readOnly={inviteBusy}
                    disabled={controlsDisabled}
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
                  size="large"
                  className={`shrink-0 ${OFF_LABEL}`}
                  loading={inviteBusy}
                  disabled={controlsDisabled || inviteValue.trim() === ""}
                  aria-describedby={inviteMessage ? inviteMessageId : undefined}
                  onClick={onInvite}
                >
                  {inviteLabel}
                </Button>
              </div>
              {!isLoading && !showLoadError ? (
                // The words sit in the gap below the row, so nothing moves.
                <div
                  role="status"
                  className={inviteMessage ? "-mb-5 mt-1" : undefined}
                >
                  {inviteMessage ? (
                    <p
                      id={inviteMessageId}
                      className={
                        inviteMessage.kind === "sent"
                          ? "text-x-small-paragraph text-[var(--color-content-default-tertiary)]"
                          : FAILURE_WORDS
                      }
                    >
                      {inviteMessage.text}
                    </p>
                  ) : justInvited.length > 0 ? (
                    <span className="sr-only">{copy.inviteSent}</span>
                  ) : null}
                </div>
              ) : null}
            </div>

            {!isLoading ? (
              <div className="flex w-full shrink-0 flex-col items-start gap-3">
                <p
                  id={`${titleId}-people`}
                  className="w-full text-small-label text-[var(--color-content-default-secondary)]"
                >
                  {copy.peopleWithAccess}
                </p>
                <PeopleList
                  {...people}
                  labelledBy={`${titleId}-people`}
                  readers={shownReaders}
                />
                {overflowLabel ? (
                  <Button
                    id={`${titleId}-everyone`}
                    type="button"
                    buttonType="ghost"
                    palette="default"
                    size="small"
                    className="-my-2 -ml-[var(--space-250)]"
                    onClick={onOpenEveryone}
                  >
                    {overflowLabel}
                  </Button>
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
                    className="w-full text-small-label text-[var(--color-content-default-secondary)]"
                  >
                    {copy.whoCanRead}
                  </p>
                  <div className="flex w-full flex-wrap items-center gap-x-3">
                    <div className="flex min-w-[220px] flex-1 items-center gap-3">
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
                    {showTurnOffLink ? (
                      <Button
                        id={`${titleId}-turn-off`}
                        type="button"
                        buttonType="ghost"
                        palette="default"
                        size="large"
                        onClick={onTurnOffLink}
                        className="-mx-[var(--space-300)] shrink-0 md:ml-0 px-[var(--space-300)]!"
                      >
                        {copy.turnOffLink}
                      </Button>
                    ) : null}
                  </div>
                  {linkOn ? null : (
                    <p className="w-full text-small-paragraph text-[var(--color-content-default-tertiary)]">
                      {copy.inviteOnlyHint}
                    </p>
                  )}
                </>
              ) : null}
            </div>

            {showLinkField ? (
              <div className="flex w-full flex-col items-start gap-2">
                <div className="flex w-full items-center gap-2">
                  <input
                    readOnly
                    value={shareUrlDisplay}
                    aria-label={copy.anyoneWithLink}
                    className="h-[44px] min-w-0 flex-1 text-ellipsis rounded-[8px] border border-solid border-[var(--color-border-default-control)] bg-[var(--color-surface-default-secondary)] px-3 py-2.5 text-[16px] leading-[20px] text-[var(--color-content-default-primary)] outline-none focus-visible:shadow-[var(--shadow-focus-default)]"
                  />
                  <CopyLinkButton
                    copyLabel={copy.copyLink}
                    copiedLabel={copy.copied}
                    copied={linkCopied}
                    describedBy={copyFailed ? copyFailedId : undefined}
                    onClick={onCopyLink}
                  />
                </div>
                <HintOrFailure
                  id={copyFailedId}
                  hint={showTurnOffLink ? copy.linkHint : null}
                  failure={copyFailed ? copy.copyFailed : null}
                />
                <span role="status" className="sr-only">
                  {linkCopied ? copy.copiedLive : null}
                </span>
              </div>
            ) : null}

            {showConfirm ? (
              <div className="flex w-full flex-col items-start gap-4 overflow-hidden rounded-[8px] bg-[var(--color-surface-default-secondary)] p-4">
                <p className="w-full text-small-paragraph text-[var(--color-content-default-primary)]">
                  {copy.confirmBody}
                </p>
                <Checkbox
                  checked={communityAgreed}
                  label={copy.communityAgreed}
                  className="!gap-3 [&>span.min-w-0>span]:font-medium [&>span.min-w-0>span]:!leading-[18px]"
                  onChange={(data) => onCommunityAgreedChange(data.checked)}
                />
                <div className="flex w-full flex-wrap items-center gap-x-3 gap-y-2">
                  <Button
                    type="button"
                    buttonType="filled"
                    palette="default"
                    size="small"
                    className="shrink-0"
                    loading={turnOnBusy}
                    aria-describedby={turnOnError ? turnOnErrorId : undefined}
                    onClick={onTurnOnLink}
                  >
                    {copy.turnOnLink}
                  </Button>
                  <div role="alert" className="-my-1 flex-1 basis-[180px]">
                    {turnOnError ? (
                      <p id={turnOnErrorId} className={FAILURE_WORDS}>
                        {turnOnError}
                      </p>
                    ) : null}
                  </div>
                </div>
              </div>
            ) : null}
          </>
        ) : null}
      </CreateModalBody>

      {part === "remove" ? (
        <ModalFooter
          showCancelButton
          showNextButton
          danger
          cancelButtonText={copy.removeCancel}
          nextButtonText={copy.remove}
          cancelButtonDisabled={removeBusy}
          error={showRemoveError ? copy.removeFailed : null}
          errorPlace="beside"
          onCancel={onCancelRemove}
          onNext={onConfirmRemove}
        />
      ) : part === "turnOff" ? (
        <ModalFooter
          showCancelButton
          showNextButton
          danger
          cancelButtonText={copy.turnOffKeep}
          nextButtonText={copy.turnOffLink}
          cancelButtonDisabled={turnOffBusy}
          error={showSaveError ? copy.saveFailed : null}
          errorPlace="beside"
          onCancel={onKeepLink}
          onNext={onConfirmTurnOff}
        />
      ) : (
        <ModalFooter
          showCancelButton={!doneIsMain}
          cancelButtonText={copy.done}
          onCancel={onClose}
          showNextButton={doneIsMain || showRetryLoad}
          nextButtonText={doneIsMain ? copy.done : copy.retry}
          onNext={doneIsMain ? onClose : onRetryLoad}
          error={showLoadError ? copy.loadFailed : isLoading ? null : undefined}
          errorPlace="beside"
        />
      )}
    </CreateModalFrame>
  );
});

ShareView.displayName = "ShareView";
