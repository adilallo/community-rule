"use client";

import { Suspense, useId } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslation } from "../../contexts/MessagesContext";
import Login from "../../components/modals/Login";
import LoginForm from "../../components/modals/Login/LoginForm";
import type { WrongInviteAccount } from "../../../lib/create/confirmLinkPaths";

const loginPageBgClass =
  "flex min-h-[100dvh] min-h-0 flex-col overflow-y-auto bg-[var(--color-surface-invert-brand-primary)]";

function LoginLoadingFallback() {
  const t = useTranslation("pages.login");
  return (
    <div className={`${loginPageBgClass} flex items-center justify-center`}>
      <p className="text-[14px] text-[var(--color-content-default-primary)]">
        {t("loadingFallback")}
      </p>
    </div>
  );
}

type LoginPageClientProps = {
  privacyEnabled: boolean;
  /** Set when an invitation for someone else was opened while logged in. */
  wrongAccount: WrongInviteAccount | null;
};

function LoginWithSearchParams({
  privacyEnabled,
  wrongAccount,
}: LoginPageClientProps) {
  const router = useRouter();
  const t = useTranslation("pages.login");
  const headingId = useId();
  const closeToHome = () => {
    router.push("/");
  };

  return (
    <div className={loginPageBgClass}>
      <Login
        isOpen
        usePortal={false}
        backdropVariant="solid"
        onClose={closeToHome}
        ariaLabelledBy={headingId}
        belowCard={
          <Link href="/" className="hover:opacity-90">
            {t("backToHome")}
          </Link>
        }
      >
        <LoginForm
          privacyEnabled={privacyEnabled}
          wrongAccount={wrongAccount}
          onClose={closeToHome}
          headingId={headingId}
        />
      </Login>
    </div>
  );
}

/**
 * Full-page login shell for magic-link **error redirects** (`?error=*`) and direct `/login` visits.
 * Header **Log in** uses `AuthModalProvider` instead; this route stays for verify failures and bookmarks.
 */
export default function LoginPageClient({
  privacyEnabled,
  wrongAccount,
}: LoginPageClientProps) {
  return (
    <Suspense fallback={<LoginLoadingFallback />}>
      <LoginWithSearchParams
        privacyEnabled={privacyEnabled}
        wrongAccount={wrongAccount}
      />
    </Suspense>
  );
}
