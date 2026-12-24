"use client";

/**
 * Figma: Overlay / Modal / Ask an Organizer (22078:587823)
 * Sent 25032:48584, send failed 25032:48642
 */

import { memo, useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { AskOrganizerInquiryModalView } from "./AskOrganizerInquiryModal.view";
import type { AskOrganizerInquiryModalProps } from "./AskOrganizerInquiryModal.types";
import { ORGANIZER_INQUIRY_HONEYPOT_FIELD } from "../../../../lib/organizerInquiryConstants";
import { useTranslation } from "../../../contexts/MessagesContext";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const AskOrganizerInquiryModalContainer = memo<AskOrganizerInquiryModalProps>(
  ({ isOpen, onClose }) => {
    const t = useTranslation("modals.askOrganizerInquiry");
    const tLogin = useTranslation("pages.login");
    const copy = useMemo(
      () => ({
        title: t("title"),
        description: `${t("description")} ${t("emergencyHint")}`,
        emailLabel: t("emailLabel"),
        emailPlaceholder: t("emailPlaceholder"),
        emailInvalid: t("emailInvalid"),
        emailMissingAt: t("emailMissingAt"),
        questionLabel: t("questionLabel"),
        questionPlaceholder: t("questionPlaceholder"),
        questionTooShort: t("questionTooShort"),
        submitButton: t("submitButton"),
        closeAfterSuccess: t("closeAfterSuccess"),
        successTitle: t("successTitle"),
        successDescription: t("successDescription"),
        sendFailedTitle: t("sendFailedTitle"),
        sendFailedDescription: t("sendFailedDescription"),
        ariaDialog: t("ariaDialog"),
        honeypotLabel: t("honeypotLabel"),
        backToHome: tLogin("backToHome"),
      }),
      [t, tLogin],
    );
    const [email, setEmail] = useState("");
    const [message, setMessage] = useState("");
    const [honeypot, setHoneypot] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [success, setSuccess] = useState(false);
    const [sendFailed, setSendFailed] = useState(false);
    const [emailError, setEmailError] = useState(false);
    const [questionError, setQuestionError] = useState(false);

    useEffect(() => {
      if (!isOpen) {
        setEmail("");
        setMessage("");
        setHoneypot("");
        setSubmitting(false);
        setSuccess(false);
        setSendFailed(false);
        setEmailError(false);
        setQuestionError(false);
      }
    }, [isOpen]);

    const onEmailChange = useCallback((value: string) => {
      setEmail(value);
      setEmailError(false);
    }, []);

    const onMessageChange = useCallback((value: string) => {
      setMessage(value);
      setQuestionError(false);
    }, []);

    const onSubmit = useCallback(
      async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setSendFailed(false);
        setEmailError(false);
        setQuestionError(false);

        const trimmedEmail = email.trim().toLowerCase();
        const trimmedMessage = message.trim();
        if (!EMAIL_PATTERN.test(trimmedEmail)) {
          setEmailError(true);
          return;
        }
        if (trimmedMessage.length < 10) {
          setQuestionError(true);
          return;
        }

        setSubmitting(true);

        try {
          const res = await fetch("/api/organizer-inquiry", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
              email: trimmedEmail,
              message: trimmedMessage,
              [ORGANIZER_INQUIRY_HONEYPOT_FIELD]: honeypot,
            }),
          });

          const data: unknown = await res.json().catch(() => null);

          if (res.ok) {
            setSuccess(true);
            return;
          }

          if (res.status === 400) {
            let nextEmailError = false;
            let nextQuestionError = false;
            if (
              data &&
              typeof data === "object" &&
              "error" in data &&
              data.error &&
              typeof data.error === "object" &&
              "message" in data.error &&
              typeof (data.error as { message: unknown }).message === "string"
            ) {
              const msg = (data.error as { message: string }).message;
              const lower = msg.toLowerCase();
              if (lower.includes("email")) {
                nextEmailError = true;
              }
              if (lower.includes("character") || lower.includes("question")) {
                nextQuestionError = true;
              }
            }
            setEmailError(nextEmailError);
            setQuestionError(nextQuestionError);
            if (!nextEmailError && !nextQuestionError) {
              setSendFailed(true);
            }
            return;
          }

          setSendFailed(true);
        } catch {
          setSendFailed(true);
        } finally {
          setSubmitting(false);
        }
      },
      [email, message, honeypot],
    );

    return (
      <AskOrganizerInquiryModalView
        isOpen={isOpen}
        onClose={onClose}
        copy={copy}
        email={email}
        message={message}
        honeypot={honeypot}
        submitting={submitting}
        success={success}
        sendFailed={sendFailed}
        emailError={emailError}
        questionError={questionError}
        onEmailChange={onEmailChange}
        onMessageChange={onMessageChange}
        onHoneypotChange={setHoneypot}
        onSubmit={onSubmit}
        onDismissFailed={() => setSendFailed(false)}
      />
    );
  },
);

AskOrganizerInquiryModalContainer.displayName = "AskOrganizerInquiryModal";

export default AskOrganizerInquiryModalContainer;
