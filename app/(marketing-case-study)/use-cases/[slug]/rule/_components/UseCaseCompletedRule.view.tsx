"use client";

import type { CSSProperties } from "react";
import CommunityLogo from "../../../../../components/asset/CommunityLogo";
import { RuleColumns } from "../../../../../components/type/CommunityRule/RuleColumns";
import CreateFlowTopNav from "../../../../../components/navigation/CreateFlowTopNav";
import Alert from "../../../../../components/modals/Alert";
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
  isCopying,
  copyFailure,
  onCopyClose,
  onCopyConfirm,
}: UseCaseCompletedRuleViewProps) {
  // Not on the wrapper: the Alert in it is light.
  const textClass = fixture.hasWhiteText ? "section-white-text" : "";

  return (
    <>
      <div
        className="section-tint flex w-full flex-1 flex-col tall:min-h-0 tall:overflow-hidden"
        style={{ "--section-surface": fixture.pageBackground } as CSSProperties}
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
        <RuleColumns
          title={fixture.title}
          description={fixture.summary}
          logo={<CommunityLogo src={null} name={fixture.title} />}
          sections={sections}
          className={textClass}
        />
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
        isCopying={isCopying}
        failure={copyFailure}
        onConfirm={onCopyConfirm}
      />
    </>
  );
}
