"use client";

import type { CSSProperties } from "react";
import CommunityRule from "../../../../../components/type/CommunityRule";
import { RuleDocumentScrollRegion } from "../../../../../components/type/CommunityRule/RuleDocumentScrollRegion";
import { communityPossessive } from "../../../../../../lib/create/ruleInviteCardMeta";
import CreateFlowTopNav from "../../../../../components/navigation/CreateFlowTopNav";
import Alert from "../../../../../components/modals/Alert";
import { CreateFlowHeaderLockup } from "../../../../../(app)/create/components/CreateFlowHeaderLockup";
import type { UseCaseCompletedRuleViewProps } from "./UseCaseCompletedRule.types";

export function UseCaseCompletedRuleView({
  fixture,
  sections,
  mdUp,
  duplicateLabel,
  duplicateAriaLabel,
  exitLabel,
  onShare,
  onDuplicate,
  onExit,
  actionBanner,
  onActionBannerClose,
}: UseCaseCompletedRuleViewProps) {
  const pageBg = fixture.pageBackground;

  return (
    <>
      {/* Below `lg` title and Rule scroll together; from `lg` only the Rule scrolls. */}
      <div
        className="section-tint flex w-full flex-1 flex-col tall:min-h-0 tall:overflow-hidden"
        style={{ "--section-surface": pageBg } as CSSProperties}
      >
        <CreateFlowTopNav
          hasShare
          hasDuplicate
          duplicateLabel={duplicateLabel}
          duplicateAriaLabel={duplicateAriaLabel}
          exitLabel={exitLabel}
          palette="inverse"
          className="relative z-[21] shrink-0"
          onShare={onShare}
          onDuplicate={onDuplicate}
          onExit={onExit}
        />
        <div className="page-container flex flex-1 flex-col gap-[var(--space-600)] pt-[var(--space-800)] pb-[var(--space-800)] tall:min-h-0 tall:overflow-y-auto tall:overscroll-y-contain lg:grid lg:grid-cols-2 lg:gap-[var(--space-600)] lg:py-0 tall:lg:overflow-hidden">
          <div className="flex min-w-0 shrink-0 flex-col lg:justify-center lg:pb-8">
            <CreateFlowHeaderLockup
              title={fixture.title}
              description={fixture.summary}
              justification="left"
              palette="inverse"
            />
          </div>
          <RuleDocumentScrollRegion
            label={`${communityPossessive(fixture.title)} Rule`}
            className="scrollbar-hide relative flex min-w-0 shrink-0 flex-col overflow-x-hidden tall:lg:min-h-0 tall:lg:overflow-y-auto"
          >
            <div
              className="pointer-events-none sticky top-0 z-10 hidden h-5 shrink-0 tall:lg:block"
              style={{
                backgroundImage: `linear-gradient(to bottom, color-mix(in srgb, ${pageBg} 55%, transparent), color-mix(in srgb, ${pageBg} 20%, transparent) 50%, transparent)`,
              }}
              aria-hidden
            />
            <div className="w-full min-w-0 lg:pb-[var(--space-2400)]">
              <CommunityRule
                sections={sections}
                useCardStyle={!mdUp}
                cardAccentColor={pageBg}
                className={mdUp ? "min-w-0" : "w-full min-w-0 p-4"}
              />
            </div>
          </RuleDocumentScrollRegion>
        </div>
        {actionBanner ? (
          <div className="page-container z-20 shrink-0">
            <Alert
              type="banner"
              status={actionBanner.status}
              title={actionBanner.title}
              description={actionBanner.description}
              hasLeadingIcon
              hasBodyText={Boolean(actionBanner.description)}
              onClose={onActionBannerClose}
              className="w-full"
            />
          </div>
        ) : null}
      </div>
    </>
  );
}
