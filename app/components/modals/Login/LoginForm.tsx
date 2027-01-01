"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEnabledPages } from "../../../contexts/EnabledPagesContext";
import { useTranslation } from "../../../contexts/MessagesContext";
import Button from "../../buttons/Button";
import CreateRuleButton from "../../buttons/CreateRuleButton";
import TextInput from "../../controls/TextInput";
import CreateModalBody from "../Create/CreateModalBody.container";
import { useFadesIn } from "../Create/useFadesIn";
import ModalFooter from "../ModalFooter";
import type { AsyncConfirmOptions } from "../../../hooks/useAsyncConfirm";
import { useResendWait } from "../../../hooks/useResendWait";
import { useWorking } from "../../../hooks/useWorking";
import { LoginBackLink } from "./LoginBackLink";
import { MailHeading } from "./MailHeading";
import { SendAgainButton } from "./SendAgainButton";
import {
  fetchAuthSession,
  logout,
  requestMagicLink,
} from "../../../../lib/create/loginRequests";
import {
  draftGoesTo,
  lastAccountId,
  leaveDraftCopy,
} from "../../../../lib/create/draftAccount";
import { EMAIL_MAX_LEN } from "../../../../lib/create/isValidCreateFlowSaveEmail";
import { loginLinkWaitMessage } from "../../../../lib/create/loginLinkWait";
import { buildCreateFlowDraftPayload } from "../../../../lib/create/buildCreateFlowDraftPayload";
import { MAGIC_LINK_TTL_MINUTES } from "../../../../lib/privacyRetention";
import { safeInternalPath } from "../../../../lib/safeInternalPath";
import type { CreateFlowState } from "../../../(app)/create/types";
import type { WrongInviteAccount } from "../../../../lib/create/confirmLinkPaths";
import { withDraftSaveId } from "../../../(app)/create/utils/createFlowPaths";
import {
  clearTransferPendingFlag,
  setTransferPendingFlag,
} from "../../../(app)/create/utils/transferPendingFlag";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const LOGIN_FORM_ID = "login-magic-link-form";
/** Hangs the button's own side space outside, so its words start on the margin. */
const LEFT_LINK_CLASS = "-ml-[var(--space-300)]";
const LEGAL_LINK_CLASS =
  "rounded-[var(--radius-100)] text-[var(--color-content-default-tertiary)] underline decoration-solid underline-offset-2 outline-none focus-visible:shadow-[var(--shadow-focus-default)]";
export const LAST_LOGIN_EMAIL_KEY = "communityrule.last-login-email";

/**
 * Loaded on use: the form is behind Log in on every page, and reading a draft
 * brings the create flow's texts along.
 */
async function readDraftHere(): Promise<CreateFlowState> {
  const { readAnonymousCreateFlowState } =
    await import("../../../(app)/create/utils/anonymousDraftStorage");
  return readAnonymousCreateFlowState();
}

const loadLogoutSteps = async () => {
  const [{ keepAnswersBeforeLogout }, { openDraftCopy }, cleared] =
    await Promise.all([
      import("../../../(app)/create/utils/keepAnswersBeforeLogout"),
      import("../../../(app)/create/utils/openDraftCopy"),
      import("../../../(app)/create/utils/clearBrowserRuleData"),
    ]);
  return { keepAnswersBeforeLogout, openDraftCopy, ...cleared };
};

type LogoutQuestion = AsyncConfirmOptions & {
  answer: (_logOut: boolean) => void;
};

function readLastLoginEmail(): string {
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
  | "invite"
  | "share";

function isExpiredLinkError(errorParam: string | null): boolean {
  return errorParam === "expired_link" || errorParam === "invalid_link";
}

function loginFormHeading(
  variant: LoginFormVariant,
  sent: boolean,
  linkExpired: boolean,
  email: string,
  isUnstored: boolean,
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
      description: t(
        isUnstored ? "saveProgressNoRoomSubtitle" : "saveProgressSubtitle",
      ),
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
  if (variant === "share") {
    return {
      title: t("shareTitle"),
      description: t("shareSubtitle"),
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
  /** Fills in the address field before the last address used in this tab. */
  initialEmail?: string;
  /** Without it the wrong account page gives general advice and names nobody. */
  wrongAccount?: WrongInviteAccount | null;
  /** Sent with the link instead of the stored draft, which is an older one. */
  unstoredDraft?: () => CreateFlowState;
  /** The way on without an email. Its button shows only when this is given. */
  onDismiss?: () => void;
  /** A link went to this address, and carried this draft if there was one. */
  onSent?: (_email: string, _draft?: CreateFlowState) => void;
  /** Sent-state Close, and the dialog chrome close. */
  onClose?: () => void;
  /** Unique heading id shared with the dialog `aria-labelledby`. */
  headingId?: string;
};

export default function LoginForm({
  variant = "default",
  magicLinkNextPath,
  initialEmail,
  wrongAccount = null,
  unstoredDraft,
  onDismiss,
  onSent,
  onClose,
  headingId,
}: LoginFormProps) {
  const t = useTranslation("pages.login");
  const tFooter = useTranslation("footer");
  const tCommon = useTranslation("common");
  const { privacy, terms } = useEnabledPages();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const generatedHeadingId = useId();
  const titleId = headingId ?? generatedHeadingId;
  // The address stored in this tab comes from an effect. On a page drawn by the
  // server, reading it here would leave Send off beside a filled-in field.
  const [email, setEmail] = useState(initialEmail ?? "");
  const emailRef = useRef<HTMLInputElement>(null);
  const emailTouchedRef = useRef(false);
  const [sending, setSending] = useState(false);
  /** The button stays on while a link is sent, so focus stays on it. */
  const sendingRef = useRef(false);
  const [loggingOut, runLogout, openPage] = useWorking();
  const [emailError, setEmailError] = useState("");
  const [formError, setFormError] = useState("");
  const [sent, setSent] = useState(false);
  const { waiting: resendWaiting, startWait: startResendWait } =
    useResendWait();
  const [linkExpired, setLinkExpired] = useState(() =>
    isExpiredLinkError(searchParams.get("error")),
  );
  const [loggedInOnSpentLink, setLoggedInOnSpentLink] = useState(false);

  /** Takes the place of the wrong account page until it is answered. */
  const [question, setQuestion] = useState<LogoutQuestion | null>(null);
  const [hasAsked, setHasAsked] = useState(false);

  const nextParam = searchParams.get("next");
  const errorParam = searchParams.get("error");
  const isWrongAccount = errorParam === "stakeholder_wrong_account";

  const heading = question
    ? { title: question.title, description: question.description ?? "" }
    : loggedInOnSpentLink
      ? {
          title: t("spentLoggedInTitle"),
          description: t("spentLoggedInDescription"),
        }
      : isWrongAccount
        ? {
            title: t("wrongAccountTitle"),
            description: wrongAccount
              ? t("wrongAccountBody")
                  .replace("{invited}", () => wrongAccount.invitedEmail)
                  .replace("{signedIn}", () => wrongAccount.signedInEmail)
              : t("errors.stakeholderWrongAccount"),
          }
        : loginFormHeading(
            variant,
            sent,
            linkExpired,
            email,
            unstoredDraft !== undefined,
            t,
          );

  const fade = useFadesIn(heading.title) ? "motion-fade" : "";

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
      const rawNext = magicLinkNextPath ?? (nextParam || "/profile");
      const saveId = crypto.randomUUID();
      const nextPath = withDraftSaveId(safeInternalPath(rawNext), saveId);
      const shouldAttachDraft = shouldAttachCreateFlowDraft(variant, nextPath);
      const localDraft = !shouldAttachDraft
        ? {}
        : unstoredDraft
          ? unstoredDraft()
          : await readDraftHere();
      const draft =
        Object.keys(localDraft).length > 0
          ? {
              ...buildCreateFlowDraftPayload(localDraft),
              // The address on the draft is what makes this request a save, so
              // the email says "Open your draft" and may be sent again sooner.
              ...(variant === "saveProgress"
                ? { communitySaveEmail: trimmed }
                : {}),
            }
          : undefined;
      const takesDraft = draftGoesTo(trimmed);
      const result = await requestMagicLink(trimmed, nextPath, draft);
      if (result.ok === false) {
        setSent(false);
        if (result.retryAfterMs != null && result.retryAfterMs > 0) {
          setFormError(
            loginLinkWaitMessage(
              {
                retryAfterMs: result.retryAfterMs,
                isNetworkFull: result.isNetworkFull,
              },
              t,
            ),
          );
        } else if (result.isRefusedAddress) {
          setEmailError(t("errors.emailInvalid"));
        } else {
          setFormError(
            result.status === undefined
              ? t("errors.network")
              : t("errors.sendFailed"),
          );
        }
        return;
      }
      // With the mark, the older draft in the browser would replace this one.
      if (shouldAttachDraft && takesDraft && !unstoredDraft) {
        setTransferPendingFlag(saveId);
      }
      setEmail(trimmed);
      writeLastLoginEmail(trimmed);
      setLinkExpired(false);
      setSent(true);
      onSent?.(trimmed, takesDraft ? draft : undefined);
      startResendWait();
    } catch {
      setSent(false);
      setFormError(t("errors.network"));
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  }, [
    email,
    magicLinkNextPath,
    nextParam,
    onSent,
    startResendWait,
    stripErrorQuery,
    t,
    unstoredDraft,
    variant,
  ]);

  // An open form outlives a change of address bar, and the address can be
  // stored after the form was first drawn.
  useEffect(() => {
    if (emailTouchedRef.current) return;
    // Text entered before the page was ready fires no `onChange`, so Send
    // would miss an address the person can see.
    const inBox = emailRef.current?.value;
    if (inBox && inBox !== email) {
      emailTouchedRef.current = true;
      setEmail(inBox);
      return;
    }
    setEmail(initialEmail || readLastLoginEmail());
  }, [searchParams, email, initialEmail]);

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

  const askBeforeLogout = (options: AsyncConfirmOptions) =>
    new Promise<boolean>((resolve) => {
      setHasAsked(true);
      setQuestion({
        ...options,
        answer: (logOut) => {
          setQuestion(null);
          resolve(logOut);
        },
      });
    });

  const handleLogoutAndContinue = () =>
    runLogout(async () => {
      setFormError("");
      try {
        const { user, failed } = await fetchAuthSession();
        if (failed) {
          setFormError(t("errors.generic"));
          return;
        }
        const steps = user ? await loadLogoutSteps() : null;
        if (user && steps) {
          steps.openDraftCopy(user.id, "profile");
          if (!(await steps.keepAnswersBeforeLogout(user.id, askBeforeLogout)))
            return;
        }
        const result = await logout(user?.id);
        if (!result.ok) {
          setFormError(t("errors.generic"));
          return;
        }
        if (user && steps) {
          const last = lastAccountId();
          if (last === null || last === user.id) {
            steps.clearBrowserRuleData(user.id);
          } else {
            steps.clearTabRuleData();
          }
          leaveDraftCopy();
        }
        openPage(() => {
          router.push(safeInternalPath(nextParam));
          router.refresh();
        });
      } catch {
        setFormError(t("errors.network"));
      }
    });

  const fieldError = emailError || formError || urlErrorMessage;

  const asksForEmail = !sent && !isWrongAccount && !loggedInOnSpentLink;
  const leavesWithoutEmail = variant === "saveProgress" && Boolean(onDismiss);

  return (
    <>
      <CreateModalBody
        header={
          // Reads out "Check your email" when it takes the form's place.
          <div aria-live="polite">
            <MailHeading
              titleId={titleId}
              title={heading.title}
              description={heading.description}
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
              className={fade}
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
            {terms || privacy ? (
              <p
                className={`${fade} text-small-paragraph text-[var(--color-content-default-tertiary)]`}
              >
                {t("legalPrefix")}
                {terms ? (
                  <Link
                    href={tFooter("legal.termsOfServiceHref")}
                    className={LEGAL_LINK_CLASS}
                  >
                    {tFooter("legal.termsOfService")}
                  </Link>
                ) : null}
                {terms && privacy ? t("legalAnd") : null}
                {privacy ? (
                  <Link
                    href={tFooter("legal.privacyPolicyHref")}
                    className={LEGAL_LINK_CLASS}
                  >
                    {tFooter("legal.privacyPolicy")}
                  </Link>
                ) : null}
                {t("legalSuffix")}
              </p>
            ) : null}
          </>
        ) : null}
        {sent ? (
          <SendAgainButton
            label={sending ? t("sending") : t("sendAgain")}
            waiting={resendWaiting}
            onClick={() => void sendLink()}
          />
        ) : null}
        {asksForEmail && leavesWithoutEmail ? (
          <button
            type="button"
            disabled={sending}
            onClick={onDismiss}
            className="min-h-6 cursor-pointer self-start rounded-[var(--radius-100)] text-small-paragraph text-[var(--color-content-default-tertiary)] outline-none hover:opacity-90 focus-visible:shadow-[var(--shadow-focus-default)] disabled:cursor-default disabled:opacity-40 md:hidden"
          >
            {t("leaveWithoutEmail")}
          </button>
        ) : null}
        {loggedInOnSpentLink || question ? null : <LoginBackLink />}
      </CreateModalBody>

      {sent ? (
        <ModalFooter
          // New on the page, or Close would not take focus from the lost field.
          key="sent"
          showNextButton
          nextButtonText={t("close")}
          nextButtonAutoFocus
          onNext={onClose}
        />
      ) : question ? (
        <ModalFooter
          key="question"
          footerContent={
            <>
              <Button
                size="medium"
                autoFocus
                onClick={() => question.answer(false)}
              >
                {question.cancelText}
              </Button>
              <Button
                buttonType="outline"
                size="medium"
                onClick={() => question.answer(true)}
              >
                {question.proceedText}
              </Button>
            </>
          }
        />
      ) : isWrongAccount ? (
        <ModalFooter
          key="wrong-account"
          nextButtonAutoFocus={hasAsked}
          showNextButton
          nextButtonText={t("logoutAndContinue")}
          nextButtonLoading={loggingOut}
          nextButtonLoadingText={tCommon("buttons.opening")}
          onNext={() => void handleLogoutAndContinue()}
          error={formError || null}
        />
      ) : loggedInOnSpentLink ? (
        <ModalFooter
          footerContent={
            <>
              <CreateRuleButton size="medium" buttonType="outline">
                {t("spentLoggedInCreate")}
              </CreateRuleButton>
              <Button href="/profile" size="medium">
                {t("spentLoggedInProfile")}
              </Button>
            </>
          }
        />
      ) : (
        <ModalFooter
          showNextButton
          nextButtonText={t(linkExpired ? "sendNewLink" : "sendMagicLink")}
          nextButtonDisabled={email.trim() === ""}
          nextButtonLoading={sending}
          nextButtonLoadingText={t("sending")}
          nextButtonForm={LOGIN_FORM_ID}
          startContent={
            onDismiss && !leavesWithoutEmail ? (
              <Button
                buttonType="ghost"
                size="medium"
                disabled={sending}
                onClick={onDismiss}
                className={LEFT_LINK_CLASS}
              >
                {t("continueWithoutSaving")}
              </Button>
            ) : undefined
          }
          footerContent={
            leavesWithoutEmail ? (
              // On phones it is the line under the terms instead.
              <Button
                buttonType="outline"
                size="medium"
                disabled={sending}
                onClick={onDismiss}
                className="max-md:hidden"
              >
                {t("leaveWithoutEmail")}
              </Button>
            ) : undefined
          }
        />
      )}
    </>
  );
}
