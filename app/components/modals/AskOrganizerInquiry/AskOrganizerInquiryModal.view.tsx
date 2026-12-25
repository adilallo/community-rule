"use client";

import Create from "../Create";
import TextInput from "../../controls/TextInput";
import TextArea from "../../controls/TextArea";
import {
  ASK_ORGANIZER_INQUIRY_FORM_ID,
  ORGANIZER_INQUIRY_HONEYPOT_FIELD,
} from "../../../../lib/organizerInquiryConstants";
import type { AskOrganizerInquiryModalViewProps } from "./AskOrganizerInquiryModal.types";

const EMERGENCY_HINT_ID = `${ASK_ORGANIZER_INQUIRY_FORM_ID}-emergency-hint`;

/**
 * Figma: Overlay / Modal / Ask an Organizer (22078:587823)
 * Sent 25032:48584, send failed 25032:48642
 */
export function AskOrganizerInquiryModalView({
  isOpen,
  onClose,
  copy,
  formRef,
  email,
  message,
  honeypot,
  submitting,
  success,
  sendFailed,
  emailError,
  questionError,
  onEmailChange,
  onMessageChange,
  onHoneypotChange,
  onSubmit,
}: AskOrganizerInquiryModalViewProps) {
  return (
    <Create
      isOpen={isOpen}
      onClose={onClose}
      title={success ? copy.successTitle : copy.title}
      description={success ? copy.successDescription : copy.description}
      showBackButton={false}
      nextButtonText={success ? copy.closeAfterSuccess : copy.submitButton}
      nextButtonForm={success ? undefined : ASK_ORGANIZER_INQUIRY_FORM_ID}
      nextButtonAutoFocus={success}
      error={success ? undefined : sendFailed ? copy.sendFailed : null}
      onNext={onClose}
      ariaLabel={copy.ariaDialog}
      // Turning Send off would drop the focus on it, so it only dims.
      className={submitting ? "[&_button[type=submit]]:opacity-60" : ""}
      startContent={
        <span role="status" className="sr-only">
          {success ? `${copy.successTitle}. ${copy.successDescription}` : null}
        </span>
      }
    >
      {success ? null : (
        <form
          ref={formRef}
          id={ASK_ORGANIZER_INQUIRY_FORM_ID}
          aria-busy={submitting}
          className="relative flex flex-col gap-6"
          onSubmit={onSubmit}
          noValidate
        >
          <TextInput
            type="email"
            name="email"
            autoComplete="email"
            label={copy.emailLabel}
            placeholder={copy.emailPlaceholder}
            value={email}
            onChange={(e) => onEmailChange(e.target.value)}
            readOnly={submitting}
            error={emailError !== null}
            textHint={emailError ?? false}
            className="max-md:h-11"
            inputSize="medium"
            hasHelpIcon={false}
          />

          <div className="flex flex-col gap-[var(--space-200)]">
            <TextArea
              name="message"
              label={copy.questionLabel}
              placeholder={copy.questionPlaceholder}
              value={message}
              onChange={(e) => onMessageChange(e.target.value)}
              readOnly={submitting}
              error={questionError !== null}
              textHint={questionError ?? false}
              aria-describedby={EMERGENCY_HINT_ID}
            />
            <p
              id={EMERGENCY_HINT_ID}
              className="text-x-small-paragraph text-[color:var(--color-content-default-tertiary)]"
            >
              {copy.emergencyHint}
            </p>
          </div>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-0 h-px w-px overflow-hidden opacity-0"
          >
            <label htmlFor={`${ASK_ORGANIZER_INQUIRY_FORM_ID}-${ORGANIZER_INQUIRY_HONEYPOT_FIELD}`}>
              {copy.honeypotLabel}
            </label>
            <input
              id={`${ASK_ORGANIZER_INQUIRY_FORM_ID}-${ORGANIZER_INQUIRY_HONEYPOT_FIELD}`}
              type="text"
              name={ORGANIZER_INQUIRY_HONEYPOT_FIELD}
              tabIndex={-1}
              autoComplete="off"
              value={honeypot}
              onChange={(e) => onHoneypotChange(e.target.value)}
            />
          </div>
        </form>
      )}
    </Create>
  );
}
