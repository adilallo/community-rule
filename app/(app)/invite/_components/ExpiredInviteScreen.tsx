"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useTranslation } from "../../../contexts/MessagesContext";
import Logo from "../../../components/asset/Logo";
import Icon from "../../../components/asset/icon";
import Button from "../../../components/buttons/Button";
import TextInput from "../../../components/controls/TextInput";
import { EMAIL_MAX_LEN } from "../../../../lib/create/isValidCreateFlowSaveEmail";
import { INVITE_EMAIL_PATTERN } from "../../../../lib/create/parseInviteEmails";
import { resendExpiredStakeholderInvite } from "../../../../lib/create/api";

/**
 * Figma: "Invite - Link expired" (25218:115205), phone (24397:24398).
 * No frame shows it for a deleted Rule.
 */
export function ExpiredInviteScreen({
  ruleDeleted = false,
}: {
  ruleDeleted?: boolean;
}) {
  const t = useTranslation("pages.invite");
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const headingRef = useRef<HTMLHeadingElement>(null);
  const errorId = useId();
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState("");
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [answer, setAnswer] = useState<"sent" | "deleted" | null>(null);

  const shown = ruleDeleted ? "deleted" : (answer ?? "expired");
  const heading = {
    expired: { title: t("expiredTitle"), description: t("expiredDescription") },
    sent: { title: t("sentTitle"), description: t("sentBody") },
    deleted: { title: t("deletedTitle"), description: t("deletedDescription") },
  }[shown];

  // The button that had focus is gone once there is an answer.
  useEffect(() => {
    if (answer) headingRef.current?.focus();
  }, [answer]);

  async function sendLink() {
    const trimmed = email.trim().toLowerCase();
    if (!INVITE_EMAIL_PATTERN.test(trimmed)) {
      setEmailError(
        t(trimmed.includes("@") ? "emailInvalid" : "emailMissingAt"),
      );
      return;
    }
    if (token.length < 10) {
      setFormError(t("missingToken"));
      return;
    }
    setEmailError("");
    setFormError("");
    setSubmitting(true);
    const result = await resendExpiredStakeholderInvite(token, trimmed);
    setSubmitting(false);
    if (result.ok === false) {
      if (result.retryAfterMs) {
        const seconds = Math.max(1, Math.ceil(result.retryAfterMs / 1000));
        setFormError(t("rateLimited").replace("{seconds}", String(seconds)));
        return;
      }
      setFormError(result.error || t("genericError"));
      return;
    }
    setAnswer(result.ruleDeleted ? "deleted" : "sent");
  }

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[var(--color-surface-default-primary)]">
      <header className="page-container flex shrink-0 items-center py-[var(--space-300)] md:py-[var(--space-400)]">
        <Logo size="createFlow" wordmark />
      </header>
      <div className="page-container flex flex-1 flex-col items-center pt-[56px] pb-[var(--space-600)] md:pt-[120px]">
        <div className="flex w-full max-w-[440px] flex-1 flex-col gap-[var(--space-800)] md:flex-none">
          <div className="flex size-[56px] items-center justify-center rounded-full bg-[var(--color-surface-invert-brand-primary)] text-[var(--color-content-invert-primary)]">
            <Icon name="link" />
          </div>
          <div className="flex flex-col gap-[var(--space-300)]">
            <h1
              ref={headingRef}
              tabIndex={-1}
              className="font-bricolage-grotesque text-medium-heading text-[var(--color-content-default-primary)] outline-none md:text-x-large-heading"
            >
              {heading.title}
            </h1>
            <p className="text-medium-paragraph text-[var(--color-content-default-secondary)]">
              {heading.description}
            </p>
          </div>
          {shown === "expired" ? (
            <form
              className="flex flex-col gap-[var(--space-400)]"
              onSubmit={(event) => {
                event.preventDefault();
                void sendLink();
              }}
              noValidate
            >
              <div className="[&_label]:font-medium">
                <TextInput
                  label={t("emailLabel")}
                  placeholder={t("emailPlaceholder")}
                  type="email"
                  name="email"
                  autoComplete="email"
                  inputMode="email"
                  hasHelpIcon={false}
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    setEmailError("");
                    setFormError("");
                  }}
                  disabled={submitting}
                  error={Boolean(emailError)}
                  maxLength={EMAIL_MAX_LEN}
                />
                <div role="alert">
                  {emailError || formError ? (
                    <p
                      id={errorId}
                      className="pt-[var(--space-400)] text-small-paragraph text-[var(--color-content-default-negative-primary)]"
                    >
                      {emailError || formError}
                    </p>
                  ) : null}
                </div>
              </div>
              <Button
                type="submit"
                size="large"
                buttonType="filled"
                palette="default"
                disabled={submitting}
                aria-describedby={emailError || formError ? errorId : undefined}
                className="w-full"
              >
                {t("sendNewLink")}
              </Button>
              <p className="text-small-paragraph text-[var(--color-content-default-tertiary)]">
                {t("notInvitedAddress")}
              </p>
            </form>
          ) : null}
          <Link
            href="/"
            className="mt-auto self-center text-small-paragraph text-[var(--color-content-default-secondary)] underline underline-offset-[3px] md:mt-0 md:self-start"
          >
            {t("backToHome")}
          </Link>
        </div>
      </div>
    </div>
  );
}
