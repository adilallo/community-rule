"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslation } from "../../../contexts/MessagesContext";
import { emailChangeVerifyPath } from "../../../../lib/create/confirmLinkPaths";
import { ConfirmLinkScreen } from "../../_components/ConfirmLinkScreen";

function EmailChangeConfirmFallback() {
  const t = useTranslation("pages.profile");
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-[var(--color-surface-invert-brand-primary)]">
      <p className="text-[14px] text-[var(--color-content-default-primary)]">
        {t("loading")}
      </p>
    </div>
  );
}

function EmailChangeConfirmWithParams() {
  const t = useTranslation("pages.profile");
  const tLogin = useTranslation("pages.login");
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";

  return (
    <ConfirmLinkScreen
      title={t("emailChangeConfirmTitle")}
      description={t("emailChangeConfirmDescription")}
      buttonLabel={t("emailChangeConfirmButton")}
      action={emailChangeVerifyPath(token)}
      token={token}
      backHref="/"
      backLabel={tLogin("backToHome")}
      missingTitle={t("emailChangeConfirmMissingTitle")}
      missingDescription={t("emailChangeConfirmMissingDescription")}
      missingHref="/profile"
      missingButtonLabel={t("emailChangeConfirmMissingButton")}
    />
  );
}

export default function EmailChangeConfirmPage() {
  return (
    <Suspense fallback={<EmailChangeConfirmFallback />}>
      <EmailChangeConfirmWithParams />
    </Suspense>
  );
}
