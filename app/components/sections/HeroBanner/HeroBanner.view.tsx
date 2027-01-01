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
  notice,
}: HeroBannerViewProps) {
  return (
    <section
      className="mx-auto w-full max-w-[1440px] px-[var(--space-200)] sm:px-[var(--space-250)] md:px-[var(--space-400)] lg:px-[var(--space-600)]"
      data-figma-node="18477-15473"
    >
      <div className="flex flex-col gap-[var(--space-250)]">
        <div className="relative flex flex-col gap-[var(--space-600)] overflow-hidden rounded-tl-none rounded-tr-[var(--radius-400)] rounded-br-[var(--radius-400)] rounded-bl-[var(--radius-400)] section-tint [--section-surface:var(--color-surface-invert-brand-primary)] px-[var(--space-300)] pt-[var(--space-600)] pb-[var(--space-300)] min-[560px]:px-[var(--space-250)] min-[560px]:pb-[var(--space-400)] md:gap-[var(--space-800)] md:px-[var(--space-400)] md:py-[var(--space-1200)] lg:flex-row lg:items-center lg:gap-[var(--space-600)] lg:px-[var(--space-1000)] xl:py-[var(--space-2400)]">
          <HeroDecor
            className="pointer-events-none absolute z-0
                      left-0 top-0
                      translate-x-[-97px] translate-y-[15px] md:translate-y-[249px] lg:translate-y-[120px] xl:translate-y-[15px]
                      w-[1540px] h-[645px]"
          />

          <div className="relative z-10 flex w-full flex-col lg:grid lg:min-w-0 lg:flex-1 lg:grid-cols-1 lg:grid-rows-[1fr_auto_1fr] lg:self-stretch">
            {notice ? (
              <div className="pb-[var(--space-600)] md:pb-[var(--space-800)]">
                {notice}
              </div>
            ) : null}
            <div className="flex w-full flex-col gap-[var(--space-500)] md:gap-[var(--space-600)] lg:row-start-2 xl:gap-[var(--space-800)]">
              <ContentLockup
                variant="hero"
                titleContent={
                  <>
                    <span className="inline-flex items-center gap-[var(--space-150)] md:gap-[var(--space-200)] xl:gap-[var(--space-300)]">
                      {title}
                      {/* eslint-disable-next-line @next/next/no-img-element -- decorative shape SVG */}
                      <img
                        src={getAssetPath(contentLockupShapePath())}
                        alt=""
                        className="size-[21px] shrink-0 max-[360px]:size-[18px] min-[560px]:size-[35px] md:size-[30px] lg:size-[33px] xl:size-[42px]"
                        role="presentation"
                      />
                    </span>
                    <span>{subtitle}</span>
                  </>
                }
                description={description}
              />
              <div className="relative z-10 flex flex-wrap items-start gap-[var(--space-300)]">
                <Button
                  buttonType="filled"
                  palette="inverse"
                  size="large"
                  {...createRuleLink}
                >
                  {createRuleCta}
                </Button>
                <Button
                  buttonType="outline"
                  palette="inverse"
                  size="large"
                  href={facilitatorHref}
                  className="max-w-full text-center max-md:whitespace-normal"
                >
                  {facilitatorCta}
                </Button>
              </div>
            </div>
          </div>

          <HeroTeamRuleCard
            title={ruleTitle}
            description={ruleDescription}
            categories={ruleCategories}
            ariaLabel={ruleAriaLabel}
            onOpen={onOpenRule}
            className="z-10 lg:min-w-0 lg:flex-1"
            ruleClassName="md:rule-l md:[--rule-edge-space:var(--space-400)] md:[--rule-gap:var(--space-400)]"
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
