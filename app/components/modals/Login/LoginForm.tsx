"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTranslation } from "../../../contexts/MessagesContext";
import Button from "../../buttons/Button";
import TextInput from "../../controls/TextInput";
import HeaderLockup from "../../type/HeaderLockup";
import Alert from "../Alert";
import CreateModalBody from "../Create/CreateModalBody.container";
import ModalFooter from "../ModalFooter";
import { LoginBackLink } from "./LoginBackLink";
import {
  fetchAuthSession,
  logout,
  requestMagicLink,
} from "../../../../lib/create/api";
import { EMAIL_MAX_LEN } from "../../../../lib/create/isValidCreateFlowSaveEmail";
import { buildCreateFlowDraftPayload } from "../../../../lib/create/buildCreateFlowDraftPayload";
import { MAGIC_LINK_TTL_MINUTES } from "../../../../lib/privacyRetention";
import { safeInternalPath } from "../../../../lib/safeInternalPath";
import {
  clearTransferPendingFlag,
  readAnonymousCreateFlowState,
  setTransferPendingFlag,
} from "../../../(app)/create/utils/anonymousDraftStorage";

/** Mail icon for login modal (inline SVG; same pattern as InfoMessageBox ExclamationIconInline). */
function MailIconInline() {
  return (
    <svg
      width={22}
      height={22}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0"
      aria-hidden
      data-name="Asset / Icon / mail"
    >
      <path
        fill="#000000"
        d="M1.5 8.67v8.58a3 3 0 0 0 3 3h15a3 3 0 0 0 3-3V8.67l-8.928 5.493a3 3 0 0 1-3.144 0L1.5 8.67Z"
      />
      <path
        fill="#000000"
        d="M22.5 6.908V6.75A2.25 2.25 0 0 0 20.25 4.5h-16.5A2.25 2.25 0 0 0 1.5 6.75v.158l9.714 5.978a1.5 1.5 0 0 0 1.572 0L22.5 6.908Z"
      />
    </svg>
  );
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const LOGIN_FORM_ID = "login-magic-link-form";
/** Hangs the button's own side space outside, so its words start on the margin. */
const LEFT_LINK_CLASS = "-ml-[var(--space-300)]";
export const LAST_LOGIN_EMAIL_KEY = "communityrule.last-login-email";

function readLastLoginEmail(): string {
  if (typeof sessionStorage === "undefined") return "";
  try {
    return sessionStorage.getItem(LAST_LOGIN_EMAIL_KEY) ?? "";
  } catch {
    return "";
  }
}

function writeLastLoginEmail(email: string): void {
  try {
    sessionStorage.setItem(LAST_LOGIN_EMAIL_KEY, email);
  } catch {
    /* private mode */
  }
}

export type LoginFormVariant =
  | "default"
  | "saveProgress"
  | "keepRule"
  | "invite";

function isExpiredLinkError(errorParam: string | null): boolean {
  return errorParam === "expired_link" || errorParam === "invalid_link";
}

function loginFormHeading(
  variant: LoginFormVariant,
  sent: boolean,
  linkExpired: boolean,
  email: string,
  t: (_key: string) => string,
): { title: string; description: string } {
  if (sent) {
    return {
      title: t("successTitle"),
      description: t("sentBody")
        .replace("{email}", email)
        .replace("{minutes}", String(MAGIC_LINK_TTL_MINUTES)),
    };
  }
  if (linkExpired) {
    return { title: t("expiredTitle"), description: t("expiredBody") };
  }
  if (variant === "saveProgress") {
    return {
      title: t("saveProgressTitle"),
      description: t("saveProgressSubtitle"),
    };
  }
  if (variant === "keepRule") {
    return {
      title: t("keepRuleTitle"),
      description: t("keepRuleSubtitle"),
    };
  }
  if (variant === "invite") {
    return {
      title: t("inviteTitle"),
      description: t("inviteSubtitle"),
    };
  }
  return { title: t("title"), description: t("subtitle") };
}

function shouldAttachCreateFlowDraft(
  variant: LoginFormVariant,
  nextPath: string,
): boolean {
  if (variant === "keepRule") return false;
  return (
    variant === "saveProgress" ||
    variant === "invite" ||
    nextPath.includes("syncDraft=1")
  );
}

export type LoginFormProps = {
  variant?: LoginFormVariant;
  /** Overrides URL `next` for `requestMagicLink` (e.g. create-flow exit modal). */
  magicLinkNextPath?: string;
  /** When false, the login legal line links terms only. */
  privacyEnabled?: boolean;
  /** `keepRule`: Continue without saving. */
  onDismiss?: () => void;
  /** Sent-state Close, and the dialog chrome close. */
  onClose?: () => void;
  /** Unique heading id shared with the dialog `aria-labelledby`. */
  headingId?: string;
};

export default function LoginForm({
  variant = "default",
  magicLinkNextPath,
  privacyEnabled = false,
  onDismiss,
  onClose,
  headingId,
}: LoginFormProps) {
  const t = useTranslation("pages.login");
  const tFooter = useTranslation("footer");
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const generatedHeadingId = useId();
  const titleId = headingId ?? generatedHeadingId;
  const [email, setEmail] = useState(() => readLastLoginEmail());
  const [submitting, setSubmitting] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [formError, setFormError] = useState("");
  const [sent, setSent] = useState(false);
  const [linkExpired, setLinkExpired] = useState(() =>
    isExpiredLinkError(searchParams.get("error")),
  );
  const [loggedInOnSpentLink, setLoggedInOnSpentLink] = useState(false);

  const nextParam = searchParams.get("next");
  const errorParam = searchParams.get("error");
  const invitedEmail = searchParams.get("invited") ?? "";
  const signedInEmail = searchParams.get("signedIn") ?? "";
  const isWrongAccount = errorParam === "stakeholder_wrong_account";

  const heading = loggedInOnSpentLink
    ? {
        title: t("spentLoggedInTitle"),
        description: t("spentLoggedInDescription"),
      }
    : isWrongAccount
    ? {
        title: t("wrongAccountTitle"),
        description:
          invitedEmail && signedInEmail
            ? t("wrongAccountBody")
                .replace("{invited}", invitedEmail)
                .replace("{signedIn}", signedInEmail)
            : t("errors.stakeholderWrongAccount"),
      }
    : loginFormHeading(variant, sent, linkExpired, email, t);

  /** Drop `error` from the URL so URL-driven messages don’t linger after a new attempt. */
  const stripErrorQuery = useCallback(() => {
    if (!searchParams.get("error")) return;
    const params = new URLSearchParams(searchParams.toString());
    params.delete("error");
    const q = params.toString();
    router.replace(q ? `${pathname}?${q}` : pathname, { scroll: false });
  }, [pathname, router, searchParams]);

  const sendLink = useCallback(async () => {
    stripErrorQuery();
    setEmailError("");
    setFormError("");
    const trimmed = email.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(trimmed)) {
      setSent(false);
      setEmailError(
        t(
          trimmed.includes("@")
            ? "errors.emailInvalid"
            : "errors.emailMissingAt",
        ),
      );
      return;
    }
    setSubmitting(true);
    try {
      const rawNext = magicLinkNextPath ?? nextParam;
      const nextPath = safeInternalPath(rawNext);
      const shouldAttachDraft = shouldAttachCreateFlowDraft(variant, nextPath);
      const localDraft = readAnonymousCreateFlowState();
      const draft =
        shouldAttachDraft && Object.keys(localDraft).length > 0
          ? buildCreateFlowDraftPayload(localDraft)
          : undefined;
      const result = await requestMagicLink(trimmed, nextPath, draft);
      if (result.ok === false) {
        setSent(false);
        if (result.retryAfterMs != null && result.retryAfterMs > 0) {
          const seconds = Math.ceil(result.retryAfterMs / 1000);
          setFormError(
            t("errors.rateLimited").replace("{seconds}", String(seconds)),
          );
        } else {
          setFormError(result.error || t("errors.generic"));
        }
        return;
      }
      if (shouldAttachDraft) {
        setTransferPendingFlag();
      }
      setEmail(trimmed);
      writeLastLoginEmail(trimmed);
      setLinkExpired(false);
      setSent(true);
    } catch {
      setSent(false);
      setFormError(t("errors.network"));
    } finally {
      setSubmitting(false);
    }
  }, [
    email,
    magicLinkNextPath,
    nextParam,
    stripErrorQuery,
    t,
    variant,
  ]);

  useEffect(() => {
    if (isExpiredLinkError(errorParam)) {
      setLinkExpired(true);
      clearTransferPendingFlag();
      let cancelled = false;
      void fetchAuthSession().then(({ user }) => {
        if (!cancelled && user) setLoggedInOnSpentLink(true);
      });
      return () => {
        cancelled = true;
      };
    }
    setLoggedInOnSpentLink(false);
    return undefined;
  }, [errorParam]);

  const urlErrorMessage =
    errorParam === "server" ? t("errors.serverError") : "";

  const handleLogoutAndContinue = useCallback(async () => {
    setFormError("");
    setSubmitting(true);
    try {
      const result = await logout();
      if (!result.ok) {
        setFormError(t("errors.generic"));
        return;
      }
      router.push(safeInternalPath(nextParam));
      router.refresh();
    } catch {
      setFormError(t("errors.network"));
    } finally {
      setSubmitting(false);
    }
  }, [nextParam, router, t]);

  const submitLabel = linkExpired ? t("sendNewLink") : t("sendMagicLink");

  const asksForEmail = !sent && !isWrongAccount && !loggedInOnSpentLink;

  return (
    <>
      <CreateModalBody
        header={
          <div className="flex flex-col gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--color-surface-invert-brand-primary)]">
              <MailIconInline />
            </div>
            <HeaderLockup
              titleId={titleId}
              title={heading.title}
              description={heading.description}
              justification="left"
              size="M"
              className="pt-0 pb-0"
            />
          </div>
        }
      >
        {asksForEmail ? (
          <>
            <form
              id={LOGIN_FORM_ID}
              onSubmit={(e) => {
                e.preventDefault();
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
                onChange={(e) => {
                  setEmail(e.target.value);
                  setEmailError("");
                  stripErrorQuery();
                }}
                disabled={submitting}
                error={Boolean(emailError)}
                textHint={
                  emailError ||
                  (variant === "saveProgress"
                    ? t("saveProgressEmailHint")
                    : variant === "invite"
                      ? t("inviteEmailHint")
                      : false)
                }
                hasHelpIcon={false}
                maxLength={EMAIL_MAX_LEN}
              />
            </form>
            <p className="text-small-paragraph text-[var(--color-content-default-tertiary)]">
              {t("legalPrefix")}
              <Link
                href={tFooter("legal.termsOfServiceHref")}
                className="text-[var(--color-content-default-tertiary)] underline decoration-solid underline-offset-2"
              >
                {tFooter("legal.termsOfService")}
              </Link>
              {privacyEnabled ? (
                <>
                  {t("legalAnd")}
                  <Link
                    href={tFooter("legal.privacyPolicyHref")}
                    className="text-[var(--color-content-default-tertiary)] underline decoration-solid underline-offset-2"
                  >
                    {tFooter("legal.privacyPolicy")}
                  </Link>
                </>
              ) : null}
              {t("legalSuffix")}
            </p>
          </>
        ) : null}
      </CreateModalBody>

      {(urlErrorMessage || formError) && (
        <div className="pointer-events-none fixed inset-x-0 top-4 z-[10000] flex justify-center px-4 md:top-6">
          <div className="pointer-events-auto flex w-full max-w-[560px] flex-col gap-2">
            {urlErrorMessage ? (
              <Alert
                type="banner"
                status="danger"
                size="s"
                title={urlErrorMessage}
                hasBodyText={false}
                hasLeadingIcon
                onClose={() => {
                  stripErrorQuery();
                }}
                className="w-full"
              />
            ) : null}
            {formError ? (
              <Alert
                type="banner"
                status="danger"
                size="s"
                title={formError}
                hasBodyText={false}
                hasLeadingIcon
                onClose={() => {
                  setFormError("");
                }}
                className="w-full"
              />
            ) : null}
          </div>
        </div>
      )}

      {sent ? (
        <ModalFooter
          showNextButton
          nextButtonText={t("close")}
          nextButtonAutoFocus
          onNext={onClose}
          startContent={
            <Button
              buttonType="ghost"
              size="medium"
              disabled={submitting}
              onClick={() => void sendLink()}
              className={LEFT_LINK_CLASS}
            >
              {t("sendAgain")}
            </Button>
          }
        />
      ) : isWrongAccount ? (
        <ModalFooter
          showNextButton
          nextButtonText={t("logoutAndContinue")}
          nextButtonDisabled={submitting}
          onNext={() => void handleLogoutAndContinue()}
          startContent={<LoginBackLink />}
        />
      ) : loggedInOnSpentLink ? (
        <ModalFooter
          footerContent={
            <>
              <Button
                href="/create/informational"
                size="medium"
                buttonType="outline"
              >
                {t("spentLoggedInCreate")}
              </Button>
              <Button href="/profile" size="medium">
                {t("spentLoggedInProfile")}
              </Button>
            </>
          }
        />
      ) : (
        <ModalFooter
          showNextButton
          nextButtonText={submitLabel}
          nextButtonForm={LOGIN_FORM_ID}
          nextButtonDisabled={submitting}
          startContent={
            onDismiss ? (
              <Button
                buttonType="ghost"
                size="medium"
                disabled={submitting}
                onClick={onDismiss}
                className={LEFT_LINK_CLASS}
              >
                {t("continueWithoutSaving")}
              </Button>
            ) : (
              <LoginBackLink />
            )
          }
        />
      )}
    </>
  );
}
