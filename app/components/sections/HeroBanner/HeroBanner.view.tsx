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
      className="bg-transparent px-[var(--space-200)] sm:px-[var(--space-250)] md:px-[var(--space-400)] lg:px-[var(--space-600)] xl:px-[var(--space-1200)]"
      data-figma-node="18477-15473"
    >
      <div className="flex flex-col gap-[var(--space-250)]">
        <div className="relative flex flex-col gap-[var(--space-600)] overflow-hidden rounded-tl-none rounded-tr-[var(--radius-400)] rounded-br-[var(--radius-400)] rounded-bl-[var(--radius-400)] section-tint [--section-surface:var(--color-surface-invert-brand-primary)] p-[var(--space-300)] sm:p-[var(--space-400)] md:gap-[var(--space-1200)] md:p-[var(--space-1800)] lg:flex-row lg:items-center lg:gap-[var(--space-1200)] lg:px-[var(--space-1800)] lg:py-[var(--space-1200)] xl:py-[var(--space-1800)]">
          <HeroDecor
            className="pointer-events-none absolute z-0
                      left-0 top-0
                      translate-x-[-72px] translate-y-[26px] sm:translate-x-[-78px] sm:translate-y-[24px] md:translate-x-[-86px] md:translate-y-[16px] lg:translate-x-[-88px] lg:translate-y-[16px]
                      w-[1540px] h-[645px] scale-[1.04]"
          />

          <div className="relative z-10 flex w-full flex-col gap-[var(--space-150)] sm:gap-[var(--space-300)] md:gap-[var(--space-500)] lg:flex-1">
            <ContentLockup
              titleContent={
                <>
                  <span className="inline-flex items-center gap-[10px]">
                    {title}
                    {/* eslint-disable-next-line @next/next/no-img-element -- decorative shape SVG */}
                    <img
                      src={getAssetPath(contentLockupShapePath())}
                      alt=""
                      className="size-[27px] shrink-0 sm:size-[33px]"
                      role="presentation"
                    />
                  </span>
                  <span>{subtitle}</span>
                </>
              }
              description={description}
            />
            <div className="relative z-10 flex flex-wrap items-start justify-start gap-x-[var(--space-200)] gap-y-[var(--space-200)]">
              <Button
                buttonType="filled"
                palette="inverse"
                size="large"
                href={facilitatorHref}
              >
                {facilitatorCta}
              </Button>
              <Button
                buttonType="outline"
                palette="inverse"
                size="large"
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
            className="z-10 lg:w-[568px] lg:shrink-0"
            ruleClassName="md:rule-l md:[--rule-description-inset:var(--space-300)] md:[--rule-edge-space:var(--space-400)] md:[--rule-gap:var(--space-400)] md:[--rule-header:136px] md:[--rule-section-gap:var(--space-400)] md:[--rule-title-pad:var(--space-600)_var(--space-400)]"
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
