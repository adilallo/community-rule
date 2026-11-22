"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslation } from "../../../contexts/MessagesContext";
import { inviteVerifyPath } from "../../../../lib/create/confirmLinkPaths";
import {
  INVITE_COPY_QUERY,
  INVITE_COPY_VALUE,
} from "../../../../lib/create/invitePaths";
import { ConfirmLinkScreen } from "../../_components/ConfirmLinkScreen";

function InviteConfirmFallback() {
  const t = useTranslation("pages.invite");
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-[var(--color-surface-invert-brand-primary)]">
      <p className="text-[14px] text-[var(--color-content-default-primary)]">
        {t("loadingFallback")}
      </p>
    </div>
  );
}

function InviteConfirmWithParams() {
  const t = useTranslation("pages.invite");
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const copy = searchParams.get(INVITE_COPY_QUERY) === INVITE_COPY_VALUE;

  return (
    <ConfirmLinkScreen
      title={t("confirmTitle")}
      description={t("confirmDescription")}
      buttonLabel={t("confirmButton")}
      action={inviteVerifyPath(token, { copy })}
      token={token}
      backHref="/"
      backLabel={t("backToHome")}
      missingTitle={t("confirmMissingTitle")}
      missingDescription={t("confirmMissingDescription")}
      missingHref="/"
      missingButtonLabel={t("backToHome")}
    />
  );
}

export default function InviteConfirmPage() {
  return (
    <Suspense fallback={<InviteConfirmFallback />}>
      <InviteConfirmWithParams />
    </Suspense>
  );
}
