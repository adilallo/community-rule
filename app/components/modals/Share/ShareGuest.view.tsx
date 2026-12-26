"use client";

import Button from "../../buttons/Button";
import Checkbox from "../../controls/Checkbox";
import CreateModalBody from "../Create/CreateModalBody.container";
import CreateModalFrame from "../Create/CreateModalFrame.container";
import ModalFooter from "../ModalFooter";
import ModalHeader from "../ModalHeader";
import {
  CopyLinkButton,
  FAILURE_WORDS,
  HintOrFailure,
  ShareGlyph,
} from "./ShareParts";
import type { ShareGuestViewProps } from "./ShareGuest.types";

export function ShareGuestView({
  onClose,
  dialogRef,
  overlayRef,
  whoCanReadRef,
  titleId,
  copy,
  communityName,
  loadFailed,
  onRetryLoad,
  linkOn,
  stopsOnSentence,
  worksUntil,
  communityAgreed,
  onCommunityAgreedChange,
  turnOnBusy,
  turnOnError,
  onTurnOnLink,
  linkAddress,
  linkCopied,
  copyFailed,
  onCopyLink,
  turnOffBusy,
  turnOffFailed,
  onTurnOffLink,
  onLogInToInvite,
  onLogInToKeep,
}: ShareGuestViewProps) {
  const turnOnErrorId = `${titleId}-turn-on-error`;
  const turnOffErrorId = `${titleId}-turn-off-error`;
  const copyErrorId = `${titleId}-copy-error`;

  return (
    <CreateModalFrame
      isOpen
      onOverlayClick={onClose}
      // One height in every state, less where the window has no room for it. It has to
      // win over the height that every dialog holds.
      className="md:min-h-[min(590px,calc(100dvh-64px))]!"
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
        header={
          <div data-figma-node="27162-504477" className="flex flex-col gap-2">
            <h1
              id={titleId}
              className="w-full truncate font-bricolage-grotesque text-medium-heading text-[var(--color-content-default-primary)]"
            >
              {copy.title}
            </h1>
            <p className="min-h-6 w-full truncate text-medium-paragraph text-[var(--color-content-default-tertiary)]">
              {communityName ?? (loadFailed ? null : copy.loading)}
            </p>
          </div>
        }
      >
        {communityName !== null ? (
          <>
            <div className="relative flex w-full flex-col gap-2">
              <p className="text-small-label text-[var(--color-content-default-secondary)]">
                {copy.whoCanRead}
              </p>
              <div className="flex min-h-[30px] items-center gap-3">
                <ShareGlyph name={linkOn ? "language" : "lock"} />
                <p
                  ref={whoCanReadRef}
                  tabIndex={-1}
                  className="min-w-0 flex-1 text-small-label text-[var(--color-content-default-primary)] outline-none"
                >
                  {linkOn ? copy.anyoneWithLink : copy.onlyYou}
                </p>
                {linkOn ? (
                  <Button
                    buttonType="ghost"
                    size="small"
                    className="-mr-[var(--space-250)]"
                    loading={turnOffBusy}
                    aria-describedby={
                      turnOffFailed ? turnOffErrorId : undefined
                    }
                    onClick={onTurnOffLink}
                  >
                    {copy.turnOffLink}
                  </Button>
                ) : null}
              </div>
              {/* Sits in the gap below the row, so nothing moves. */}
              <div role="alert" className="absolute inset-x-0 top-full pt-0.5">
                {turnOffFailed ? (
                  <p id={turnOffErrorId} className={FAILURE_WORDS}>
                    {copy.turnOffFailed}
                  </p>
                ) : null}
              </div>
            </div>

            {linkOn ? (
              <>
                <div className="flex w-full flex-col gap-2">
                  <div className="flex w-full items-center gap-2">
                    <input
                      readOnly
                      value={linkAddress}
                      aria-label={copy.anyoneWithLink}
                      className="h-11 min-w-0 flex-1 text-ellipsis rounded-[8px] border border-solid border-[var(--color-border-default-control)] bg-[var(--color-surface-default-secondary)] px-3 py-2.5 text-[16px] leading-[20px] text-[var(--color-content-default-primary)] outline-none focus-visible:shadow-[var(--shadow-focus-default)]"
                    />
                    <CopyLinkButton
                      copyLabel={copy.copyLink}
                      copiedLabel={copy.copied}
                      copied={linkCopied}
                      describedBy={copyFailed ? copyErrorId : undefined}
                      onClick={onCopyLink}
                    />
                  </div>
                  <HintOrFailure
                    id={copyErrorId}
                    hint={copy.linkHint}
                    failure={copyFailed ? copy.copyFailed : null}
                  />
                  <span role="status" className="sr-only">
                    {linkCopied ? copy.copiedLive : null}
                  </span>
                </div>
                {worksUntil ? (
                  <div className="flex w-full flex-col items-start gap-4 rounded-[8px] bg-[var(--color-surface-default-secondary)] px-3 py-4">
                    <div className="flex w-full flex-col gap-1">
                      <p className="text-small-label text-[var(--color-content-default-primary)]">
                        {worksUntil}
                      </p>
                      <p className="text-small-paragraph text-[var(--color-content-default-tertiary)]">
                        {copy.keepLinkBody}
                      </p>
                    </div>
                    <Button
                      buttonType="outline"
                      size="small"
                      onClick={onLogInToKeep}
                    >
                      {copy.logInToKeep}
                    </Button>
                  </div>
                ) : null}
              </>
            ) : (
              <div className="flex w-full flex-col items-start gap-4 rounded-[8px] bg-[var(--color-surface-default-secondary)] px-3 py-4">
                <p className="text-small-paragraph text-[var(--color-content-default-primary)]">
                  {copy.confirmBody}
                  {stopsOnSentence ? ` ${stopsOnSentence}` : null}
                </p>
                <Checkbox
                  checked={communityAgreed}
                  label={copy.communityAgreed}
                  className="!gap-3 [&>span.min-w-0>span]:font-medium [&>span.min-w-0>span]:!leading-[18px]"
                  onChange={(data) => onCommunityAgreedChange(data.checked)}
                />
                <div className="flex min-h-8 w-full items-center gap-3">
                  <Button
                    size="small"
                    loading={turnOnBusy}
                    aria-describedby={turnOnError ? turnOnErrorId : undefined}
                    onClick={onTurnOnLink}
                  >
                    {copy.turnOnLink}
                  </Button>
                  <div role="alert" className="min-w-0 flex-1">
                    {turnOnError ? (
                      <p id={turnOnErrorId} className={FAILURE_WORDS}>
                        {turnOnError}
                      </p>
                    ) : null}
                  </div>
                </div>
              </div>
            )}

            {linkOn && worksUntil ? null : (
              <Button
                buttonType="ghost"
                size="small"
                className="-ml-[var(--space-250)] self-start"
                onClick={onLogInToInvite}
              >
                {copy.logInToInvite}
              </Button>
            )}
          </>
        ) : null}
      </CreateModalBody>

      <ModalFooter
        showCancelButton
        cancelButtonText={copy.done}
        onCancel={onClose}
        showNextButton={loadFailed}
        nextButtonText={copy.retry}
        onNext={onRetryLoad}
        error={loadFailed ? copy.loadFailed : undefined}
        errorPlace="beside"
      />
    </CreateModalFrame>
  );
}

ShareGuestView.displayName = "ShareGuestView";
