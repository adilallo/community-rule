"use client";

import { memo, type ReactNode } from "react";
import Avatar from "../../asset/Avatar";
import Button from "../../buttons/Button";
import Checkbox from "../../controls/Checkbox";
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
  LOADING_FADE,
  LoadingRow,
  LoadingWords,
  WhoCanReadRow,
} from "./ShareParts";
import type { ShareCopy, ShareViewProps } from "./Share.types";

// The shared off label is too dark to read on a dialog's black surface.
const OFF_LABEL = "disabled:text-[var(--color-content-default-tertiary)]!";

function PersonRow(props: {
  initials: string;
  email: string;
  /** Follows the owner's own address. */
  you?: string;
  roleLabel: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex min-h-8 w-full shrink-0 items-center gap-3">
      <Avatar
        alt=""
        initials={props.initials}
        size="medium"
        shape="circle"
        variant="filled"
      />
      <div className="flex min-w-0 flex-1 items-baseline gap-2 md:gap-3">
        <p className="min-w-0 flex-1 text-small-paragraph text-[var(--color-content-default-primary)] wrap-anywhere md:text-medium-paragraph">
          {props.email}
          {props.you ? (
            <span className="ml-1 text-small-paragraph text-[var(--color-content-default-tertiary)]">
              {" "}
              {props.you}
            </span>
          ) : null}
        </p>
        {props.action}
        <p className="shrink-0 text-small-paragraph text-[var(--color-content-default-tertiary)]">
          {props.roleLabel}
        </p>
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
      email={reader.email}
      roleLabel={roleLabel}
      action={
        <Button
          id={removeId}
          type="button"
          buttonType="ghost"
          palette="default"
          size="medium"
          disabled={disabled}
          className={`-my-[3px] -mr-2 -ml-3 ${OFF_LABEL}`}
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
          email={props.ownerEmail}
          you={copy.you}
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
  peopleLabelRef,
  shownReaders,
  overflowLabel,
  onOpenEveryone,
  whoCanReadRef,
  linkOn,
  linkCanChange,
  onChangeLink,
  shareUrlDisplay,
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
  // One filled button at a time: Copy link, Turn on link and Try again come first.
  const doneIsMain = !linkOn && !showRetryLoad;
  const inviteMessageId = `${titleId}-invite-message`;
  const copyFailedId = `${titleId}-copy-failed`;
  const linkButtonLabel = linkOn
    ? copy.turnOffLink
    : showConfirm
      ? copy.shareByLinkCancel
      : copy.shareByLink;
  const [beforeEmail, afterEmail] = copy.removeTitle.split("{email}");
  const { heading, line } = {
    share: { heading: copy.title, line: communityName },
    remove: {
      heading: (
        <>
          {beforeEmail}
          <span className="block max-w-full wrap-anywhere md:inline-block">
            {removingReader?.email}
            {afterEmail}
          </span>
        </>
      ),
      line: copy.removeBody,
    },
    turnOff: { heading: copy.turnOffTitle, line: copy.turnOffBody },
  }[part];
  const isQuestion = part === "remove" || part === "turnOff";

  return (
    <CreateModalFrame
      isOpen={isOpen}
      onOverlayClick={onClose}
      className={className}
      ariaLabel={copy.title}
      ariaLabelledBy={titleId}
      overlayRef={overlayRef}
      dialogRef={dialogRef}
      presentation={part === "turnOff" ? "bottomSheet" : "fullscreen"}
    >
      <ModalHeader
        onClose={onClose}
        showMoreOptionsButton={false}
        closeButtonAriaLabel={copy.closeDialogAriaLabel}
      />

      <CreateModalBody
        header={
          <div data-figma-node="24972-2094" className="flex flex-col gap-2">
            <h1
              id={titleId}
              className={`w-full font-bricolage-grotesque text-medium-heading text-[var(--color-content-default-primary)] ${
                part === "share" ? "truncate" : ""
              }`}
            >
              {heading}
            </h1>
            {isLoading ? (
              <div className={LOADING_FADE}>
                <LoadingWords width="w-[200px]" />
              </div>
            ) : (
              <p
                className={`w-full text-medium-paragraph text-[var(--color-content-default-tertiary)] ${
                  isQuestion ? "" : "truncate"
                }`}
              >
                {line}
              </p>
            )}
          </div>
        }
      >
        {part === "share" ? (
          <>
            <div className="w-full">
              <div className="flex w-full items-start gap-2">
                <div className="min-w-0 flex-1" onPasteCapture={onInvitePaste}>
                  <TextInput
                    ref={inviteFieldRef}
                    type="email"
                    inputSize="medium"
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
                  loadingText={copy.inviteSending}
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
                  className={inviteMessage ? "-mb-6 mt-1" : undefined}
                >
                  {inviteMessage ? (
                    <p
                      id={inviteMessageId}
                      className={
                        inviteMessage.kind === "sent"
                          ? "text-small-paragraph text-[var(--color-content-default-tertiary)]"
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
                  ref={peopleLabelRef}
                  id={`${titleId}-people`}
                  tabIndex={-1}
                  className="w-full text-medium-label text-[var(--color-content-default-secondary)] outline-none"
                >
                  {copy.peopleWithAccess}
                </p>
                <PeopleList
                  labelledBy={`${titleId}-people`}
                  titleId={titleId}
                  copy={copy}
                  ownerEmail={ownerEmail}
                  ownerInitials={ownerInitials}
                  readers={shownReaders}
                  justInvited={justInvited}
                  disabled={controlsDisabled}
                  onRemoveReader={onRemoveReader}
                />
                {overflowLabel ? (
                  <Button
                    type="button"
                    buttonType="ghost"
                    palette="default"
                    size="medium"
                    className="-my-[7px] -ml-3"
                    onClick={onOpenEveryone}
                  >
                    {overflowLabel}
                  </Button>
                ) : null}
              </div>
            ) : (
              <>
                <p role="status" className="sr-only">
                  {copy.loading}
                </p>
                <LoadingRow label="w-[130px]" words="w-[180px]" />
                <LoadingRow label="w-[160px]" words="w-[150px]" />
              </>
            )}

            {!isLoading ? (
              <div className="flex w-full flex-col items-start gap-3">
                <p className="w-full text-medium-label text-[var(--color-content-default-secondary)]">
                  {copy.whoCanRead}
                </p>
                <WhoCanReadRow
                  icon={linkOn ? "language" : "lock"}
                  words={linkOn ? copy.anyoneWithLink : copy.inviteOnly}
                  wordsRef={whoCanReadRef}
                >
                  {linkCanChange ? (
                    <Button
                      id={`${titleId}-change-link`}
                      type="button"
                      buttonType="ghost"
                      palette="default"
                      size="medium"
                      disabled={controlsDisabled}
                      className={`-my-[3px] -mr-3 shrink-0 ${OFF_LABEL}`}
                      onClick={onChangeLink}
                    >
                      {linkButtonLabel}
                    </Button>
                  ) : null}
                </WhoCanReadRow>

                {linkOn ? (
                  <div className="flex w-full flex-col items-start gap-2">
                    <div className="flex w-full items-center gap-2">
                      <input
                        readOnly
                        value={shareUrlDisplay}
                        aria-label={copy.anyoneWithLink}
                        className="h-[44px] min-w-0 flex-1 text-ellipsis rounded-[8px] border border-solid border-[var(--color-border-default-field)] bg-[var(--color-surface-default-secondary)] px-3 py-2.5 text-[16px] leading-[20px] text-[var(--color-content-default-primary)] outline-none focus-visible:shadow-[var(--shadow-focus-default)]"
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
                      hint={linkCanChange ? copy.linkHint : null}
                      failure={copyFailed ? copy.copyFailed : null}
                    />
                    <span role="status" className="sr-only">
                      {linkCopied ? copy.copiedLive : null}
                    </span>
                  </div>
                ) : null}

                {showConfirm ? (
                  <div className="flex w-full flex-col items-start gap-3">
                    <p className="w-full text-medium-paragraph text-[var(--color-content-default-primary)]">
                      {copy.confirmBody}
                    </p>
                    <Checkbox
                      size="m"
                      checked={communityAgreed}
                      label={copy.communityAgreed}
                      className="!gap-3"
                      onChange={(data) => onCommunityAgreedChange(data.checked)}
                    />
                  </div>
                ) : null}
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
          nextButtonLoading={removeBusy}
          nextButtonLoadingText={copy.removing}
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
          nextButtonLoading={turnOffBusy}
          nextButtonLoadingText={copy.turningOffLink}
          cancelButtonDisabled={turnOffBusy}
          error={showSaveError ? copy.saveFailed : undefined}
          errorPlace="beside"
          onCancel={onKeepLink}
          onNext={onConfirmTurnOff}
        />
      ) : showConfirm ? (
        <ModalFooter
          showNextButton
          nextButtonText={copy.turnOnLink}
          // Off while it works, it would drop focus.
          nextButtonDisabled={!communityAgreed && !turnOnBusy}
          nextButtonLoading={turnOnBusy}
          nextButtonLoadingText={copy.turningOnLink}
          onNext={onTurnOnLink}
          error={turnOnError}
          errorPlace="beside"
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
