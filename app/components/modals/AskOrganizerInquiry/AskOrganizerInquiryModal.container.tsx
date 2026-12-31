"use client";

/**
 * Figma: Overlay / Modal / Ask an Organizer (22078:587823)
 * Sent 25032:48584, send failed 25032:48642, leave question 26167:486418
 */

import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { AskOrganizerInquiryModalView } from "./AskOrganizerInquiryModal.view";
import type { AskOrganizerInquiryModalProps } from "./AskOrganizerInquiryModal.types";
import {
  ORGANIZER_INQUIRY_EMAIL_MAX,
  ORGANIZER_INQUIRY_HONEYPOT_FIELD,
  ORGANIZER_INQUIRY_MESSAGE_MAX,
  ORGANIZER_INQUIRY_MESSAGE_MIN,
} from "../../../../lib/organizerInquiryConstants";
import { sendForm } from "../../../../lib/sendForm";
import { useTranslation } from "../../../contexts/MessagesContext";
import { useAskBeforeClosing } from "../../../hooks/useAskBeforeClosing";
import { useStayOnBackspace } from "../../../hooks/useStayOnBackspace";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const AskOrganizerInquiryModalContainer = memo<AskOrganizerInquiryModalProps>(
  ({ isOpen, onClose }) => {
    const t = useTranslation("modals.askOrganizerInquiry");
    const copy = useMemo(
      () => ({
        title: t("title"),
        description: t("description"),
        emergencyHint: t("emergencyHint"),
        emailLabel: t("emailLabel"),
        emailPlaceholder: t("emailPlaceholder"),
        questionLabel: t("questionLabel"),
        questionPlaceholder: t("questionPlaceholder"),
        submitButton: t("submitButton"),
        submitting: t("submitting"),
        closeAfterSuccess: t("closeAfterSuccess"),
        successTitle: t("successTitle"),
        successDescription: t("successDescription"),
        sendFailed: t("sendFailed"),
        ariaDialog: t("ariaDialog"),
        honeypotLabel: t("honeypotLabel"),
      }),
      [t],
    );
    const [email, setEmail] = useState("");
    const [message, setMessage] = useState("");
    const [honeypot, setHoneypot] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [success, setSuccess] = useState(false);
    const [sendFailed, setSendFailed] = useState(false);
    const [emailError, setEmailError] = useState<string | null>(null);
    const [questionError, setQuestionError] = useState<string | null>(null);
    const [refusals, setRefusals] = useState(0);
    const formRef = useRef<HTMLFormElement>(null);
    const attemptRef = useRef<symbol | null>(null);
    useStayOnBackspace(submitting);

    const { requestClose, confirmDialog } = useAskBeforeClosing(
      !success && message.trim() !== "",
      onClose,
      {
        title: t("leaveTitle"),
        description: t("leaveDescription"),
        proceedText: t("leaveProceed"),
        cancelText: t("leaveCancel"),
        keepLast: true,
      },
    );
    const close = useCallback(() => {
      if (!submitting) void requestClose();
    }, [requestClose, submitting]);

    // After the render, so a screen reader hears the field with its error.
    useEffect(() => {
      formRef.current
        ?.querySelector<HTMLElement>('[aria-invalid="true"]')
        ?.focus();
    }, [refusals]);

    useEffect(() => {
      if (!isOpen) {
        attemptRef.current = null;
        setEmail("");
        setMessage("");
        setHoneypot("");
        setSubmitting(false);
        setSuccess(false);
        setSendFailed(false);
        setEmailError(null);
        setQuestionError(null);
      }
    }, [isOpen]);

    const onEmailChange = useCallback((value: string) => {
      setEmail(value);
      setEmailError(null);
    }, []);

    const onMessageChange = useCallback((value: string) => {
      setMessage(value);
      setQuestionError(null);
    }, []);

    const refuse = useCallback(
      (nextEmailError: string | null, nextQuestionError: string | null) => {
        setEmailError(nextEmailError);
        setQuestionError(nextQuestionError);
        setRefusals((count) => count + 1);
      },
      [],
    );

    const onSubmit = useCallback(
      async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (submitting) return;
        setSendFailed(false);

        const trimmedEmail = email.trim().toLowerCase();
        const trimmedMessage = message.trim();
        const emailProblem = !trimmedEmail
          ? t("emailMissing")
          : trimmedEmail.includes("@")
            ? t("emailInvalid")
            : t("emailMissingAt");
        const emailBad =
          !EMAIL_PATTERN.test(trimmedEmail) ||
          trimmedEmail.length > ORGANIZER_INQUIRY_EMAIL_MAX;
        const over = trimmedMessage.length - ORGANIZER_INQUIRY_MESSAGE_MAX;
        const questionProblem =
          trimmedMessage.length < ORGANIZER_INQUIRY_MESSAGE_MIN
            ? t("questionTooShort")
            : over > 0
              ? t("questionTooLong")
                  .replace("{over}", over.toLocaleString("en"))
                  .replace(
                    "{max}",
                    ORGANIZER_INQUIRY_MESSAGE_MAX.toLocaleString("en"),
                  )
              : null;
        if (emailBad || questionProblem) {
          refuse(emailBad ? emailProblem : null, questionProblem);
          return;
        }

        // Closed and opened again, the dialog holds another question. An answer
        // to the old one must not touch it.
        const attempt = Symbol("send");
        attemptRef.current = attempt;
        const isCurrent = () => attemptRef.current === attempt;
        setSubmitting(true);

        try {
          const res = await sendForm("/api/organizer-inquiry", {
            email: trimmedEmail,
            message: trimmedMessage,
            [ORGANIZER_INQUIRY_HONEYPOT_FIELD]: honeypot,
          });
          if (!isCurrent()) return;
          const data = res.body;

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
            if (nextEmailError || nextQuestionError) {
              refuse(
                nextEmailError ? emailProblem : null,
                nextQuestionError ? t("questionTooShort") : null,
              );
              return;
            }
          }

          setSendFailed(true);
        } catch {
          if (isCurrent()) setSendFailed(true);
        } finally {
          if (isCurrent()) setSubmitting(false);
        }
      },
      [email, message, honeypot, refuse, submitting, t],
    );

    return (
      <>
        <AskOrganizerInquiryModalView
          isOpen={isOpen}
          onClose={close}
          copy={copy}
          formRef={formRef}
          email={email}
          message={message}
          honeypot={honeypot}
          isEmpty={email.trim() === "" && message.trim() === ""}
          submitting={submitting}
          success={success}
          sendFailed={sendFailed}
          emailError={emailError}
          questionError={questionError}
          onEmailChange={onEmailChange}
          onMessageChange={onMessageChange}
          onHoneypotChange={setHoneypot}
          onSubmit={onSubmit}
        />
        {confirmDialog}
      </>
    );
  },
);

AskOrganizerInquiryModalContainer.displayName = "AskOrganizerInquiryModal";

export default AskOrganizerInquiryModalContainer;
