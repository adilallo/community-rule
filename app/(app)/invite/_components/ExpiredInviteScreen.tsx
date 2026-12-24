"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useTranslation } from "../../../contexts/MessagesContext";
import Login from "../../../components/modals/Login";
import { LoginBackLink } from "../../../components/modals/Login/LoginBackLink";
import CreateModalBody from "../../../components/modals/Create/CreateModalBody.container";
import ModalFooter from "../../../components/modals/ModalFooter";
import TextInput from "../../../components/controls/TextInput";
import { EMAIL_MAX_LEN } from "../../../../lib/create/isValidCreateFlowSaveEmail";
import { INVITE_EMAIL_PATTERN } from "../../../../lib/create/parseInviteEmails";
import { resendExpiredStakeholderInvite } from "../../../../lib/create/api";

const expiredPageBgClass =
  "min-h-[100dvh] bg-[var(--color-surface-invert-brand-primary)]";

export function ExpiredInviteScreen() {
  const t = useTranslation("pages.invite");
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const titleId = useId();
  const formId = useId();
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState("");
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const heading = sent
    ? { title: t("sentTitle"), description: t("sentBody") }
    : { title: t("expiredTitle"), description: t("expiredDescription") };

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
    setSent(true);
  }

  return (
    <div className={expiredPageBgClass}>
      <Login
        isOpen
        usePortal={false}
        backdropVariant="solid"
        showCloseButton={false}
        onClose={() => {
          router.push("/");
        }}
        ariaLabelledBy={titleId}
        belowCard={
          <Link href="/" className="hover:opacity-90">
            {t("backToHome")}
          </Link>
        }
      >
        <CreateModalBody
          titleId={titleId}
          title={heading.title}
          description={heading.description}
        >
          {sent ? null : (
            <>
              {formError ? (
                <p
                  role="alert"
                  className="text-[14px] text-[var(--color-border-default-utility-negative)]"
                >
                  {formError}
                </p>
              ) : null}
              <form
                id={formId}
                onSubmit={(event) => {
                  event.preventDefault();
                  void sendLink();
                }}
                noValidate
              >
                <TextInput
                  label={t("emailLabel")}
                  placeholder={t("emailPlaceholder")}
                  type="email"
                  name="email"
                  autoComplete="email"
                  inputMode="email"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    setEmailError("");
                  }}
                  disabled={submitting}
                  error={Boolean(emailError)}
                  textHint={emailError || false}
                  maxLength={EMAIL_MAX_LEN}
                />
              </form>
              <p className="text-small-paragraph text-[var(--color-content-default-tertiary)]">
                {t("notInvitedAddress")}
              </p>
            </>
          )}
        </CreateModalBody>
        <ModalFooter
          showNextButton={!sent}
          nextButtonText={t("sendNewLink")}
          nextButtonForm={formId}
          nextButtonDisabled={submitting}
          startContent={<LoginBackLink />}
        />
      </Login>
    </div>
  );
}
