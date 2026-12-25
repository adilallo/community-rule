"use client";

/**
 * The team's Rule on the Home hero. Its name opens the whole Rule and each chip
 * opens that part. The card is not a control, because it holds some.
 */

import { memo } from "react";
import Rule from "../../cards/Rule";
import type { Category } from "../../cards/Rule/Rule.types";
import { ASSETS, getAssetPath } from "../../../../lib/assetUtils";

interface HeroTeamRuleCardProps {
  title: string;
  description: string;
  categories: Category[];
  /** Accessible name of the control that opens the whole Rule. */
  ariaLabel: string;
  onOpen: () => void;
  /** Width classes for the card. */
  className?: string;
  /** Classes for the Rule card, e.g. its larger size from a breakpoint. */
  ruleClassName?: string;
}

function HeroTeamRuleCardComponent({
  title,
  description,
  categories,
  ariaLabel,
  onOpen,
  className = "",
  ruleClassName = "",
}: HeroTeamRuleCardProps) {
  return (
    <div className={`relative w-full min-w-0 ${className}`}>
      <Rule
        title={title}
        titleAs="h2"
        onTitleClick={onOpen}
        titleEditAriaLabel={ariaLabel}
        description={description}
        expanded
        size="M"
        interactive={false}
        hideCategoryAddButton
        backgroundColor="bg-[var(--color-surface-invert-brand-primary)]"
        className={`[--rule-edge-space:var(--space-400)] [--rule-gap:var(--space-300)] [--rule-header:88px] [--rule-section-font:var(--font-inter)] [--rule-section-gap:var(--space-300)] [--rule-section-line:var(--text-paragraph-s--line-height)] [--rule-section-weight:400] [--rule-section:var(--text-paragraph-s)] [--rule-text-line:var(--text-label-s--line-height)] [--rule-text-weight:500] [--rule-text:var(--text-label-s)] [--rule-title-line:var(--text-heading-s--line-height)] [--rule-title-pad:var(--space-300)_var(--space-400)] [--rule-title:var(--text-heading-s)] [&_[data-testid=rule-title-edit]]:decoration-2 [&_[data-testid=rule-title-edit]]:underline-offset-4 [&_[data-testid=rule-title-edit]:hover]:underline [&_[data-testid=rule-title-edit]:active]:opacity-70 ${ruleClassName}`}
        categories={categories}
        icon={
          // eslint-disable-next-line @next/next/no-img-element -- decorative brand mark beside the title
          <img
            src={getAssetPath(ASSETS.LOGO)}
            alt=""
            width={88}
            height={88}
            className="forced-mark size-[65%] object-contain brightness-0"
            role="presentation"
          />
        }
      />
    </div>
  );
}

HeroTeamRuleCardComponent.displayName = "HeroTeamRuleCard";

export default memo(HeroTeamRuleCardComponent);
