"use client";

import Button from "../../buttons/Button";
import Checkbox from "../../controls/Checkbox";
import CreateModalBody from "../Create/CreateModalBody.container";
import CreateModalFrame from "../Create/CreateModalFrame.container";
import ModalFooter from "../ModalFooter";
import ModalHeader from "../ModalHeader";
import {
  CopyLinkButton,
  HintOrFailure,
  LOADING_FADE,
  LoadingRow,
  LoadingWords,
  WhoCanReadRow,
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
  const linkErrorId = `${titleId}-link-error`;
  const isLoading = communityName === null && !loadFailed;

  return (
    <CreateModalFrame
      isOpen
      onOverlayClick={onClose}
      // One height in every state, less where the window has no room for it. It has to
      // win over the height that every dialog holds.
      className="md:min-h-[min(584px,calc(100dvh-64px))]!"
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
            {isLoading ? (
              <div className={LOADING_FADE}>
                <LoadingWords width="w-[200px]" />
              </div>
            ) : (
              <p className="min-h-6 w-full truncate text-medium-paragraph text-[var(--color-content-default-tertiary)]">
                {communityName}
              </p>
            )}
          </div>
        }
      >
        {communityName !== null ? (
          <>
            <div className="flex w-full flex-col items-start gap-3">
              <p className="text-medium-label text-[var(--color-content-default-secondary)]">
                {copy.whoCanRead}
              </p>
              <WhoCanReadRow
                icon={linkOn ? "language" : "lock"}
                words={linkOn ? copy.anyoneWithLink : copy.onlyYou}
                wordsRef={whoCanReadRef}
              >
                {linkOn ? (
                  <Button
                    buttonType="ghost"
                    size="medium"
                    className="-my-[3px] -mr-3 shrink-0"
                    loading={turnOffBusy}
                    loadingText={copy.turningOffLink}
                    aria-describedby={turnOffFailed ? linkErrorId : undefined}
                    onClick={onTurnOffLink}
                  >
                    {copy.turnOffLink}
                  </Button>
                ) : null}
              </WhoCanReadRow>

              {linkOn ? (
                <div className="flex w-full flex-col gap-2">
                  <div className="flex w-full items-center gap-2">
                    <input
                      readOnly
                      value={linkAddress}
                      aria-label={copy.anyoneWithLink}
                      className="h-11 min-w-0 flex-1 text-ellipsis rounded-[8px] border border-solid border-[var(--color-border-default-field)] bg-[var(--color-surface-default-secondary)] px-3 py-2.5 text-[16px] leading-[20px] text-[var(--color-content-default-primary)] outline-none focus-visible:shadow-[var(--shadow-focus-default)]"
                    />
                    <CopyLinkButton
                      copyLabel={copy.copyLink}
                      copiedLabel={copy.copied}
                      copied={linkCopied}
                      describedBy={copyFailed ? linkErrorId : undefined}
                      onClick={onCopyLink}
                    />
                  </div>
                  <HintOrFailure
                    id={linkErrorId}
                    hint={copy.linkHint}
                    failure={
                      turnOffFailed
                        ? copy.turnOffFailed
                        : copyFailed
                          ? copy.copyFailed
                          : null
                    }
                  />
                  <span role="status" className="sr-only">
                    {linkCopied ? copy.copiedLive : null}
                  </span>
                </div>
              ) : (
                <div className="flex w-full flex-col items-start gap-3">
                  <p className="text-medium-paragraph text-[var(--color-content-default-primary)]">
                    {copy.confirmBody}
                    {stopsOnSentence ? ` ${stopsOnSentence}` : null}
                  </p>
                  <Checkbox
                    checked={communityAgreed}
                    label={copy.communityAgreed}
                    size="m"
                    className="!gap-3"
                    onChange={(data) => onCommunityAgreedChange(data.checked)}
                  />
                </div>
              )}
            </div>

            {linkOn && worksUntil ? (
              <div className="flex w-full flex-col items-start gap-3">
                <p className="text-medium-label text-[var(--color-content-default-secondary)]">
                  {worksUntil}
                </p>
                <p className="text-medium-paragraph text-[var(--color-content-default-primary)]">
                  {copy.keepLinkBody}
                </p>
                <Button
                  buttonType="outline"
                  size="medium"
                  onClick={onLogInToKeep}
                >
                  {copy.logInToKeep}
                </Button>
              </div>
            ) : (
              <Button
                buttonType="ghost"
                size="medium"
                className="-my-[3px] -ml-3 self-start"
                onClick={onLogInToInvite}
              >
                {copy.logInToInvite}
              </Button>
            )}
          </>
        ) : isLoading ? (
          <>
            <p role="status" className="sr-only">
              {copy.loading}
            </p>
            <div className="flex w-full flex-col items-start gap-3">
              <LoadingRow label="w-[160px]" words="w-[150px]" />
              <div className={`w-full ${LOADING_FADE}`}>
                <LoadingWords width="w-full" />
                <LoadingWords width="w-[320px]" />
              </div>
            </div>
          </>
        ) : null}
      </CreateModalBody>

      {communityName !== null && !linkOn ? (
        <ModalFooter
          showNextButton
          nextButtonText={copy.turnOnLink}
          nextButtonLoading={turnOnBusy}
          nextButtonLoadingText={copy.turningOnLink}
          onNext={onTurnOnLink}
          error={turnOnError}
          errorPlace="beside"
        />
      ) : (
        <ModalFooter
          showCancelButton
          cancelButtonText={copy.done}
          onCancel={onClose}
          showNextButton={loadFailed}
          nextButtonText={copy.retry}
          onNext={onRetryLoad}
          error={loadFailed ? copy.loadFailed : null}
          errorPlace="beside"
        />
      )}
    </CreateModalFrame>
  );
}

ShareGuestView.displayName = "ShareGuestView";
