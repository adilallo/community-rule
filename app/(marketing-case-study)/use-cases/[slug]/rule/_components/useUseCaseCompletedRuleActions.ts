"use client";

import { useCallback, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuthModal } from "../../../../../contexts/AuthModalContext";
import { useTranslation } from "../../../../../contexts/MessagesContext";
import {
  duplicateUseCaseTemplate,
  fetchAuthSession,
} from "../../../../../../lib/create/api";
import type { UseCaseDetailSlug } from "../../../../../../lib/useCaseSyntheticPost";
import type { UseCaseCompletedRuleFixture } from "../../../../../../lib/useCaseCompletedRule";

export type UseCaseCompletedRuleActionBanner = {
  key: string;
  status: "positive" | "danger";
  title: string;
  description?: string;
};

export function useUseCaseCompletedRuleActions({
  slug,
  fixture,
  setActionBanner,
}: {
  slug: UseCaseDetailSlug;
  fixture: UseCaseCompletedRuleFixture;
  setActionBanner: (_: UseCaseCompletedRuleActionBanner | null) => void;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { openLogin } = useAuthModal();
  const t = useTranslation("pages.useCasesCompletedRule.topNav");
  const duplicateBusy = useRef(false);

  const copyPageLink = useCallback(async () => {
    if (typeof window === "undefined") return false;
    try {
      await navigator.clipboard.writeText(window.location.href);
      setActionBanner({
        key: "shareCopied",
        status: "positive",
        title: t("shareLinkCopiedTitle"),
        description: t("shareLinkCopiedDescription"),
      });
      return true;
    } catch {
      setActionBanner({
        key: "shareCopyFailed",
        status: "danger",
        title: t("shareCopyFailedTitle"),
        description: t("shareCopyFailedDescription"),
      });
      return false;
    }
  }, [setActionBanner, t]);

  const mailtoPageLink = useCallback(() => {
    if (typeof window === "undefined") return;
    const url = window.location.href;
    const subject = encodeURIComponent(fixture.title);
    const body = encodeURIComponent(`${fixture.summary}\n\n${url}`);
    window.location.href = `mailto:?subject=${subject}&body=${body}`;
  }, [fixture.summary, fixture.title]);

  const handleDuplicate = useCallback(async () => {
    if (duplicateBusy.current) return;
    duplicateBusy.current = true;

    setActionBanner(null);
    const { user } = await fetchAuthSession();
    if (!user) {
      duplicateBusy.current = false;
      openLogin({
        nextPath:
          pathname && pathname.length > 0
            ? pathname
            : `/use-cases/${slug}/rule`,
      });
      return;
    }

    const res = await duplicateUseCaseTemplate(slug);

    if (res.ok === false) {
      duplicateBusy.current = false;
      if (res.status === 401) {
        openLogin({
          nextPath:
            pathname && pathname.length > 0
              ? pathname
              : `/use-cases/${slug}/rule`,
        });
        return;
      }

      setActionBanner({
        key: "duplicateFailed",
        status: "danger",
        title: t("duplicateFailedTitle"),
        description:
          res.status === 404
            ? t("duplicateNotFoundDescription")
            : t("duplicateFailedDescription"),
      });
      return;
    }

    router.push("/profile");
  }, [openLogin, pathname, router, setActionBanner, slug, t]);

  return {
    copyPageLink,
    mailtoPageLink,
    handleDuplicate,
  };
}
