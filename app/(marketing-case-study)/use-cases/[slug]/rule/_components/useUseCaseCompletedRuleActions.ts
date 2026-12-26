"use client";

import { useCallback } from "react";
import { useTranslation } from "../../../../../contexts/MessagesContext";
import { useExampleRuleCopy } from "../../../../../(app)/_components/useExampleRuleCopy";
import { duplicateUseCaseTemplate } from "../../../../../../lib/create/api";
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
  const t = useTranslation("pages.useCasesCompletedRule.topNav");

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

  const copyRule = useCallback(
    (communityName: string) => duplicateUseCaseTemplate(slug, communityName),
    [slug],
  );
  const onUnavailable = useCallback(() => {
    setActionBanner({
      key: "duplicateFailed",
      status: "danger",
      title: t("duplicateFailedTitle"),
      description: t("duplicateFailedDescription"),
    });
  }, [setActionBanner, t]);
  const { openCopy: startCopy, ...copy } = useExampleRuleCopy({
    copyRule,
    onUnavailable,
  });

  const openCopy = useCallback(() => {
    setActionBanner(null);
    return startCopy();
  }, [setActionBanner, startCopy]);

  return { copyPageLink, mailtoPageLink, openCopy, ...copy };
}
