"use client";

import { useCallback, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuthModal } from "../../../../../contexts/AuthModalContext";
import { useTranslation } from "../../../../../contexts/MessagesContext";
import {
  duplicateUseCaseTemplate,
  fetchAuthSession,
} from "../../../../../../lib/create/api";
import { copyReadyPath } from "../../../../../(app)/create/utils/copyReadyPath";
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
  const copyBusy = useRef(false);
  /** Whose account the copy goes to. The dialog is open while this is set. */
  const [copyEmail, setCopyEmail] = useState<string | null>(null);
  const [copyFailed, setCopyFailed] = useState(false);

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

  const askToLogIn = useCallback(() => {
    openLogin({
      nextPath:
        pathname && pathname.length > 0 ? pathname : `/use-cases/${slug}/rule`,
    });
  }, [openLogin, pathname, slug]);

  const openCopy = useCallback(async () => {
    if (copyBusy.current) return;
    copyBusy.current = true;
    setActionBanner(null);
    const { user, failed } = await fetchAuthSession();
    copyBusy.current = false;
    if (user) {
      setCopyFailed(false);
      setCopyEmail(user.email);
    } else if (failed) {
      setActionBanner({
        key: "duplicateFailed",
        status: "danger",
        title: t("duplicateFailedTitle"),
        description: t("duplicateFailedDescription"),
      });
    } else {
      askToLogIn();
    }
  }, [askToLogIn, setActionBanner, t]);

  const closeCopy = useCallback(() => {
    if (!copyBusy.current) setCopyEmail(null);
  }, []);

  const confirmCopy = useCallback(
    async (communityName: string) => {
      if (copyBusy.current) return;
      copyBusy.current = true;
      setCopyFailed(false);
      const result = await duplicateUseCaseTemplate(slug, communityName);
      if (result.ok === true) {
        router.push(copyReadyPath(result));
        return;
      }
      copyBusy.current = false;
      if (result.status === 401) {
        setCopyEmail(null);
        askToLogIn();
        return;
      }
      setCopyFailed(true);
    },
    [askToLogIn, router, slug],
  );

  return {
    copyPageLink,
    mailtoPageLink,
    copyEmail,
    copyFailed,
    openCopy,
    closeCopy,
    confirmCopy,
  };
}
