"use client";

import Image from "next/image";
import {
  getAssetPath,
  shareIconPath,
  type ShareIconName,
} from "../../../../lib/assetUtils";
import Button from "../../buttons/Button";
import Checkbox from "../../controls/Checkbox";
import CreateModalBody from "../Create/CreateModalBody.container";
import CreateModalFrame from "../Create/CreateModalFrame.container";
import ModalFooter from "../ModalFooter";
import ModalHeader from "../ModalHeader";
import type { ShareGuestViewProps } from "./ShareGuest.types";

const FAILURE_WORDS =
  "text-x-small-paragraph text-[var(--color-content-default-negative-primary)]";

function ShareGlyph(props: {
  name: ShareIconName;
  size: number;
  className?: string;
}) {
  return (
    <Image
      src={getAssetPath(shareIconPath(props.name))}
      alt=""
      width={props.size}
      height={props.size}
      className={`forced-mark shrink-0 ${props.className ?? ""}`}
      unoptimized
      aria-hidden
    />
  );
}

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
}: ShareGuestViewProps) {
  const turnOnErrorId = `${titleId}-turn-on-error`;
  const turnOffErrorId = `${titleId}-turn-off-error`;
  const copyErrorId = `${titleId}-copy-error`;

  return (
    <CreateModalFrame
      isOpen
      onOverlayClick={onClose}
      // One height in every state, less where the window has no room for it.
      className="md:min-h-[min(564px,calc(100dvh-64px))]"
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
                <ShareGlyph name={linkOn ? "language" : "lock"} size={24} />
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
              <div className="flex w-full flex-col gap-4">
                <div className="flex w-full flex-col gap-2">
                  <div className="flex w-full items-center gap-2">
                    <input
                      readOnly
                      value={linkAddress}
                      aria-label={copy.anyoneWithLink}
                      className="h-11 min-w-0 flex-1 text-ellipsis rounded-[8px] border border-solid border-[var(--color-border-default-control)] bg-[var(--color-surface-default-secondary)] px-3 py-2.5 text-[16px] font-medium leading-[20px] text-[var(--color-content-default-primary)] outline-none focus-visible:shadow-[var(--shadow-focus-default)]"
                    />
                    <Button
                      size="large"
                      aria-describedby={copyFailed ? copyErrorId : undefined}
                      leadingIcon={
                        <ShareGlyph
                          name={linkCopied ? "check" : "link"}
                          size={20}
                          className="brightness-0"
                        />
                      }
                      onClick={onCopyLink}
                    >
                      {/* Both labels stay, so the button is as wide as the longer one. */}
                      <span className="grid justify-items-center">
                        <span
                          className={`col-start-1 row-start-1 ${linkCopied ? "invisible" : ""}`}
                          aria-hidden={linkCopied || undefined}
                        >
                          {copy.copyLink}
                        </span>
                        <span
                          className={`col-start-1 row-start-1 ${linkCopied ? "" : "invisible"}`}
                          aria-hidden={!linkCopied || undefined}
                        >
                          {copy.copied}
                        </span>
                      </span>
                    </Button>
                  </div>
                  {/* The failure takes the hint's place, so nothing moves. */}
                  <div className="grid">
                    <p
                      className={`col-start-1 row-start-1 text-x-small-paragraph text-[var(--color-content-default-tertiary)] ${
                        copyFailed ? "invisible" : ""
                      }`}
                    >
                      {copy.linkHint}
                    </p>
                    <div role="alert" className="col-start-1 row-start-1">
                      {copyFailed ? (
                        <p id={copyErrorId} className={FAILURE_WORDS}>
                          {copy.copyFailed}
                        </p>
                      ) : null}
                    </div>
                  </div>
                  <span role="status" className="sr-only">
                    {linkCopied ? copy.copiedLive : null}
                  </span>
                </div>
                {stopsOnSentence ? (
                  <p className="text-small-paragraph text-[var(--color-content-default-primary)]">
                    {stopsOnSentence}
                  </p>
                ) : null}
              </div>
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

            <Button
              buttonType="ghost"
              size="small"
              className="-ml-[var(--space-250)] self-start"
              onClick={onLogInToInvite}
            >
              {copy.logInToInvite}
            </Button>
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
