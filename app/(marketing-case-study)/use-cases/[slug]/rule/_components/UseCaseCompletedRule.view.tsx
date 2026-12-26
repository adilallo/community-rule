"use client";

import type { CSSProperties } from "react";
import CommunityRule from "../../../../../components/type/CommunityRule";
import { RuleDocumentScrollRegion } from "../../../../../components/type/CommunityRule/RuleDocumentScrollRegion";
import { communityPossessive } from "../../../../../../lib/create/ruleInviteCardMeta";
import CreateFlowTopNav from "../../../../../components/navigation/CreateFlowTopNav";
import Alert from "../../../../../components/modals/Alert";
import { CreateFlowHeaderLockup } from "../../../../../(app)/create/components/CreateFlowHeaderLockup";
import { MakeACopyDialog } from "../../../../../(app)/_components/MakeACopyDialog";
import type { UseCaseCompletedRuleViewProps } from "./UseCaseCompletedRule.types";

export function UseCaseCompletedRuleView({
  fixture,
  sections,
  bannerAriaLabel,
  navAriaLabel,
  duplicateLabel,
  duplicateAriaLabel,
  exitLabel,
  onShare,
  onDuplicate,
  onExit,
  actionBanner,
  onActionBannerClose,
  copyEmail,
  copyFailed,
  onCopyClose,
  onCopyConfirm,
}: UseCaseCompletedRuleViewProps) {
  const pageBg = fixture.pageBackground;
  // Not on the wrapper: the Alert in it is light.
  const textClass = fixture.hasWhiteText ? "section-white-text" : "";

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
          bannerAriaLabel={bannerAriaLabel}
          navAriaLabel={navAriaLabel}
          palette="inverse"
          className={`relative z-[21] shrink-0 md:section-header-band ${textClass}`.trimEnd()}
          onShare={onShare}
          onDuplicate={onDuplicate}
          onExit={onExit}
        />
        <div
          className={`page-container flex flex-1 flex-col gap-[var(--space-800)] pt-[var(--space-800)] pb-[var(--space-800)] tall:min-h-0 tall:overflow-y-auto tall:overscroll-y-contain lg:grid lg:grid-cols-2 lg:gap-[var(--space-600)] lg:py-0 tall:lg:overflow-hidden ${textClass}`.trimEnd()}
        >
          <div className="title-column flex min-w-0 shrink-0 flex-col lg:justify-center lg:pb-[72px]">
            <CreateFlowHeaderLockup
              title={fixture.title}
              description={fixture.summary}
              justification="left"
              size="L"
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
              <CommunityRule sections={sections} />
            </div>
          </RuleDocumentScrollRegion>
        </div>
        {actionBanner ? (
          <div className="z-20 shrink-0">
            <Alert
              type="toast"
              status={actionBanner.status}
              title={actionBanner.title}
              description={actionBanner.description}
              hasLeadingIcon
              hasBodyText={Boolean(actionBanner.description)}
              onClose={onActionBannerClose}
            />
          </div>
        ) : null}
      </div>
      <MakeACopyDialog
        isOpen={copyEmail !== null}
        onClose={onCopyClose}
        originalName={fixture.title}
        document={fixture.document}
        viewerEmail={copyEmail ?? ""}
        failed={copyFailed}
        onConfirm={onCopyConfirm}
      />
    </>
  );
}
