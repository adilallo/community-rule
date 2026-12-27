"use client";

/**
 * Figma: "Change account email", phone (26162:193935) and desktop
 * (26162:190123). Sent state, phone (26162:193937) and desktop (26162:192539).
 */
import { useId, useRef } from "react";
import TextInput from "../../../components/controls/TextInput";
import CreateModalBody from "../../../components/modals/Create/CreateModalBody.container";
import CreateModalFrame from "../../../components/modals/Create/CreateModalFrame.container";
import { useCreateModalA11y } from "../../../components/modals/Create/useCreateModalA11y";
import { MailHeading } from "../../../components/modals/Login/MailHeading";
import { SendAgainButton } from "../../../components/modals/Login/SendAgainButton";
import ModalFooter from "../../../components/modals/ModalFooter";
import ModalHeader from "../../../components/modals/ModalHeader";
import { useTranslation } from "../../../contexts/MessagesContext";

/** Its button sits in the dialog's footer, outside the form. */
export const EMAIL_CHANGE_FORM_ID = "profile-email-change-form";

export function EmailChangeDialog({
  isOpen,
  value,
  onValueChange,
  busy,
  sent,
  resendWaiting,
  error,
  onClose,
  onSubmit,
}: {
  isOpen: boolean;
  value: string;
  onValueChange: (_value: string) => void;
  busy: boolean;
  sent: boolean;
  resendWaiting: boolean;
  error: string | null;
  onClose: () => void;
  onSubmit: () => void;
}) {
  const t = useTranslation("pages.profile");
  const tLogin = useTranslation("pages.login");
  const dialogRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  useCreateModalA11y(isOpen, onClose, dialogRef);

  const sentText = t("emailChangeSentDescription").replace(
    /\{\{email\}\}/g,
    () => value,
  );

  return (
    <CreateModalFrame
      isOpen={isOpen}
      onOverlayClick={onClose}
      ariaLabelledBy={titleId}
      overlayRef={overlayRef}
      dialogRef={dialogRef}
    >
      <ModalHeader onClose={onClose} showMoreOptionsButton={false} />

      <CreateModalBody
        titleId={titleId}
        header={
          <MailHeading
            titleId={titleId}
            title={t(sent ? "emailChangeSentTitle" : "emailChangeModalTitle")}
            description={sent ? sentText : t("emailChangeModalDescription")}
          />
        }
      >
        <p role="status" className="sr-only">
          {busy
            ? tLogin("sending")
            : sent
              ? `${t("emailChangeSentTitle")}. ${sentText}`
              : ""}
        </p>
        {/* Stays once sent: Close is its button, so focus never leaves it. */}
        <form
          id={EMAIL_CHANGE_FORM_ID}
          aria-live="polite"
          noValidate
          className={sent ? "hidden" : undefined}
          onSubmit={(event) => {
            event.preventDefault();
            if (sent) onClose();
            else onSubmit();
          }}
        >
          {sent ? null : (
            <>
              <TextInput
                type="email"
                inputSize="medium"
                label={t("emailChangeNewEmailLabel")}
                placeholder={t("emailChangeNewEmailPlaceholder")}
                value={value}
                onChange={(e) => onValueChange(e.target.value)}
                readOnly={busy}
                error={Boolean(error)}
                textHint={error ?? undefined}
                hasHelpIcon={false}
                autoComplete="email"
                inputMode="email"
              />
              {/* The line of the red words, so they move nothing when they come. */}
              {error ? null : (
                <div
                  aria-hidden="true"
                  className="mt-[var(--space-200)] h-[var(--text-x-small-paragraph--line-height)]"
                />
              )}
            </>
          )}
        </form>
        {sent ? (
          <SendAgainButton
            label={busy ? tLogin("sending") : tLogin("sendAgain")}
            waiting={resendWaiting}
            onClick={onSubmit}
          />
        ) : null}
        <button
          type="button"
          onClick={onClose}
          className="cursor-pointer self-start text-small-paragraph text-[var(--color-content-default-tertiary)] hover:opacity-90 md:hidden"
        >
          {t("emailChangeSentBack")}
        </button>
      </CreateModalBody>

      <ModalFooter
        showNextButton
        nextButtonText={
          sent ? t("emailChangeConfirmationClose") : t("emailChangeSubmit")
        }
        nextButtonLoading={busy && !sent}
        nextButtonLoadingText={sent ? undefined : tLogin("sending")}
        nextButtonForm={EMAIL_CHANGE_FORM_ID}
      />
    </CreateModalFrame>
  );
}
