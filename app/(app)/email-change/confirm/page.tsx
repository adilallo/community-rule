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
  const withoutLink = ((): { title: string; description: string } => {
    switch (searchParams.get("error")) {
      case "email_change_invalid":
      case "email_change_expired":
        return {
          title: t("emailChangeSpentTitle"),
          description: t("emailChangeSpentDescription"),
        };
      case "email_change_taken":
        return {
          title: t("emailChangeSpentTitle"),
          description: t("emailChangeVerifyTaken"),
        };
      case "email_change_server":
        return {
          title: t("emailChangeConfirmTitle"),
          description: tLogin("errors.serverError"),
        };
      default:
        return {
          title: t("emailChangeConfirmMissingTitle"),
          description: t("emailChangeConfirmMissingDescription"),
        };
    }
  })();

  return (
    <ConfirmLinkScreen
      title={t("emailChangeConfirmTitle")}
      description={t("emailChangeConfirmDescription")}
      buttonLabel={t("emailChangeConfirmButton")}
      action={emailChangeVerifyPath(token)}
      token={token}
      backHref="/"
      backLabel={tLogin("backToHome")}
      missingTitle={withoutLink.title}
      missingDescription={withoutLink.description}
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
