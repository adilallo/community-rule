"use client";

import { memo } from "react";
import Button from "../../buttons/Button";
import ContentLockup from "../../type/ContentLockup";
import {
  contentLockupShapePath,
  getAssetPath,
} from "../../../../lib/assetUtils";
import HeroDecor from "./HeroDecor";
import HeroTeamRuleCard from "./HeroTeamRuleCard";
import {
  TeamRuleFullOverlay,
  TeamRulePartOverlay,
} from "./HeroTeamRuleOverlays";
import type { HeroBannerViewProps } from "./HeroBanner.types";

function HeroBannerView({
  title,
  subtitle,
  description,
  facilitatorCta,
  facilitatorHref,
  createRuleCta,
  createRuleLink,
  ruleTitle,
  ruleDescription,
  ruleCategories,
  ruleAriaLabel,
  onOpenRule,
  fullRuleOpen,
  fullRuleSections,
  onCloseFullRule,
  partOverlay,
  onClosePart,
}: HeroBannerViewProps) {
  return (
    <section
      className="mx-auto w-full max-w-[1440px] px-[var(--space-200)] md:px-[var(--space-400)] lg:px-[var(--space-600)]"
      data-figma-node="18477-15473"
    >
      <div className="flex flex-col gap-[var(--space-250)]">
        <div className="relative flex flex-col gap-[var(--space-600)] overflow-hidden rounded-tl-none rounded-tr-[var(--radius-400)] rounded-br-[var(--radius-400)] rounded-bl-[var(--radius-400)] section-tint [--section-surface:var(--color-surface-invert-brand-primary)] p-[var(--space-300)] md:gap-[var(--space-800)] md:px-[var(--space-400)] md:py-[var(--space-1800)] lg:flex-row lg:items-center lg:gap-[var(--space-600)] lg:px-[var(--space-1000)] lg:py-[var(--space-1200)]">
          <HeroDecor
            className="pointer-events-none absolute z-0
                      left-0 top-0
                      translate-x-[-97px] translate-y-[15px] md:translate-y-[208px] lg:translate-y-[120px]
                      w-[1540px] h-[645px]"
          />

          <div className="relative z-10 flex w-full flex-col gap-[var(--space-150)] md:gap-[var(--space-500)] lg:min-w-0 lg:flex-1">
            <ContentLockup
              variant="hero"
              titleContent={
                <>
                  <span className="inline-flex items-center gap-[var(--space-150)] md:gap-[var(--space-200)]">
                    {title}
                    {/* eslint-disable-next-line @next/next/no-img-element -- decorative shape SVG */}
                    <img
                      src={getAssetPath(contentLockupShapePath())}
                      alt=""
                      className="size-[21px] shrink-0 md:size-[33px]"
                      role="presentation"
                    />
                  </span>
                  <span>{subtitle}</span>
                </>
              }
              description={description}
            />
            <div className="relative z-10 flex flex-col items-start gap-[var(--space-150)] md:gap-[var(--space-500)] lg:flex-row lg:flex-wrap lg:gap-[var(--space-200)]">
              <Button
                buttonType="filled"
                palette="inverse"
                size="small"
                className="md:button-m lg:button-l"
                href={facilitatorHref}
              >
                {facilitatorCta}
              </Button>
              <Button
                buttonType="outline"
                palette="inverse"
                size="small"
                className="md:button-m lg:button-l"
                {...createRuleLink}
              >
                {createRuleCta}
              </Button>
            </div>
          </div>

          <HeroTeamRuleCard
            title={ruleTitle}
            description={ruleDescription}
            categories={ruleCategories}
            ariaLabel={ruleAriaLabel}
            onOpen={onOpenRule}
            className="z-10 lg:min-w-0 lg:flex-1"
            ruleClassName="md:rule-l lg:max-lg2:[--rule-title:var(--text-medium-heading)] lg:max-lg2:[--rule-title-line:var(--text-medium-heading--line-height)] md:[--rule-description-inset:var(--space-300)] md:[--rule-edge-space:var(--space-400)] md:[--rule-gap:var(--space-400)] md:[--rule-header:136px] md:[--rule-section-font:var(--font-inter)] md:[--rule-section-gap:var(--space-400)] md:[--rule-section-line:var(--text-paragraph-s--line-height)] md:[--rule-section-weight:400] md:[--rule-section:var(--text-paragraph-s)] md:[--rule-text-line:var(--text-label-l--line-height)] md:[--rule-text-weight:500] md:[--rule-text:var(--text-label-l)] md:[--rule-title-line:var(--text-heading-xl--line-height)] md:[--rule-title:var(--text-heading-xl)] md:[--rule-title-pad:var(--space-600)_var(--space-400)]"
          />
        </div>
      </div>
      <TeamRulePartOverlay part={partOverlay} onClose={onClosePart} />
      <TeamRuleFullOverlay
        open={fullRuleOpen}
        title={ruleTitle}
        description={ruleDescription}
        sections={fullRuleSections}
        onClose={onCloseFullRule}
      />
    </section>
  );
}

HeroBannerView.displayName = "HeroBannerView";

export default memo(HeroBannerView);
