"use client";

import { memo, useState } from "react";
import { useRouter } from "next/navigation";
import { communityPossessive } from "../../../../../../lib/create/ruleInviteCardMeta";
import { useTranslation } from "../../../../../contexts/MessagesContext";
import { UseCaseCompletedRuleView } from "./UseCaseCompletedRule.view";
import {
  useUseCaseCompletedRuleActions,
  type UseCaseCompletedRuleActionBanner,
} from "./useUseCaseCompletedRuleActions";
import type { UseCaseCompletedRuleProps } from "./UseCaseCompletedRule.types";

/** Figma: Completed CR — use case demos (21995:39476, 21995:40092, 22015:42413). */
function UseCaseCompletedRuleContainerComponent({
  slug,
  fixture,
  sections,
}: UseCaseCompletedRuleProps) {
  const router = useRouter();
  const tTopNav = useTranslation("pages.useCasesCompletedRule.topNav");
  const [actionBanner, setActionBanner] =
    useState<UseCaseCompletedRuleActionBanner | null>(null);

  const { copyPageLink, openCopy, ...copy } = useUseCaseCompletedRuleActions({
    slug,
    fixture,
    setActionBanner,
  });

  return (
    <UseCaseCompletedRuleView
      slug={slug}
      fixture={fixture}
      sections={sections}
      bannerAriaLabel={tTopNav("bannerAriaLabel").replace(
        "{community}",
        communityPossessive(fixture.title),
      )}
      navAriaLabel={tTopNav("navAriaLabel")}
      duplicateLabel={tTopNav("duplicate")}
      duplicateAriaLabel={tTopNav("duplicateAriaLabel")}
      exitLabel={tTopNav("return")}
      onShare={() => void copyPageLink()}
      onDuplicate={() => void openCopy()}
      onExit={() => router.push(`/use-cases/${slug}`)}
      actionBanner={actionBanner}
      onActionBannerClose={() => setActionBanner(null)}
      copyEmail={copy.copyEmail}
      isCopying={copy.isCopying}
      copyFailure={copy.copyFailure}
      onCopyClose={copy.closeCopy}
      onCopyConfirm={(communityName, logoUrl) =>
        void copy.confirmCopy(communityName, logoUrl)
      }
    />
  );
}

export const UseCaseCompletedRule = memo(
  UseCaseCompletedRuleContainerComponent,
);
UseCaseCompletedRule.displayName = "UseCaseCompletedRule";
