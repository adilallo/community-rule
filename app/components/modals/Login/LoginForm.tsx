"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTranslation } from "../../../contexts/MessagesContext";
import Button from "../../buttons/Button";
import TextInput from "../../controls/TextInput";
import HeaderLockup from "../../type/HeaderLockup";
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
import { withDraftSaveId } from "../../../(app)/create/utils/createFlowPaths";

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
  const emailRef = useRef<HTMLInputElement>(null);
  const emailTouchedRef = useRef(false);
  const [sending, setSending] = useState(false);
  /** The button stays on while a link is sent, so focus stays on it. */
  const sendingRef = useRef(false);
  const [loggingOut, setLoggingOut] = useState(false);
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
    if (sendingRef.current) return;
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
    sendingRef.current = true;
    setSending(true);
    try {
      const rawNext = magicLinkNextPath ?? nextParam;
      const saveId = crypto.randomUUID();
      const nextPath = withDraftSaveId(safeInternalPath(rawNext), saveId);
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
          setFormError(
            result.status === undefined
              ? t("errors.network")
              : t("errors.sendFailed"),
          );
        }
        return;
      }
      if (shouldAttachDraft) {
        setTransferPendingFlag(saveId);
      }
      setEmail(trimmed);
      writeLastLoginEmail(trimmed);
      setLinkExpired(false);
      setSent(true);
    } catch {
      setSent(false);
      setFormError(t("errors.network"));
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  }, [email, magicLinkNextPath, nextParam, stripErrorQuery, t, variant]);

  // An open form outlives a change of address bar, and the address can be
  // stored after the form was first drawn.
  useEffect(() => {
    if (!emailTouchedRef.current) setEmail(readLastLoginEmail());
  }, [searchParams]);

  // "Send a new link" is gone when a failure brings the field back.
  useEffect(() => {
    if ((emailError || formError) && document.activeElement === document.body) {
      emailRef.current?.focus();
    }
  }, [emailError, formError]);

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
    setLoggingOut(true);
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
      setLoggingOut(false);
    }
  }, [nextParam, router, t]);

  const submitLabel = sending
    ? t("sending")
    : linkExpired
      ? t("sendNewLink")
      : t("sendMagicLink");

  const fieldError = emailError || formError || urlErrorMessage;

  const asksForEmail = !sent && !isWrongAccount && !loggedInOnSpentLink;

  return (
    <>
      <CreateModalBody
        header={
          // Reads out "Check your email" when it takes the form's place.
          <div aria-live="polite" className="flex flex-col gap-3">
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
        <p role="status" className="sr-only">
          {sending ? t("sending") : ""}
        </p>
        {asksForEmail ? (
          <>
            <form
              id={LOGIN_FORM_ID}
              aria-live="polite"
              onSubmit={(e) => {
                e.preventDefault();
                void sendLink();
              }}
              noValidate
            >
              <TextInput
                ref={emailRef}
                label={t("emailLabel")}
                placeholder={t("emailPlaceholder")}
                type="email"
                name="email"
                autoComplete="email"
                inputMode="email"
                value={email}
                onChange={(e) => {
                  emailTouchedRef.current = true;
                  setEmail(e.target.value);
                  setEmailError("");
                  setFormError("");
                  stripErrorQuery();
                }}
                readOnly={sending}
                error={Boolean(fieldError)}
                textHint={
                  fieldError ||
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

      {sent ? (
        <ModalFooter
          // New on the page, or Close would not take focus from the lost field.
          key="sent"
          showNextButton
          nextButtonText={t("close")}
          nextButtonAutoFocus
          onNext={onClose}
          startContent={
            <Button
              buttonType="ghost"
              size="medium"
              onClick={() => void sendLink()}
              className={LEFT_LINK_CLASS}
            >
              {sending ? t("sending") : t("sendAgain")}
            </Button>
          }
        />
      ) : isWrongAccount ? (
        <ModalFooter
          showNextButton
          nextButtonText={t("logoutAndContinue")}
          nextButtonDisabled={loggingOut}
          onNext={() => void handleLogoutAndContinue()}
          error={formError || null}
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
          startContent={
            onDismiss ? (
              <Button
                buttonType="ghost"
                size="medium"
                disabled={sending}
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
