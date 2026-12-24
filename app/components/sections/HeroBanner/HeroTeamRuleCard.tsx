"use client";

/**
 * The team's Rule on the Home hero and in the guide. A press on a chip opens
 * that part; a press anywhere else on the card opens the whole Rule.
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
    <div
      className={`relative w-full min-w-0 cursor-pointer ${className}`}
      onClick={(event) => {
        if (
          (event.target as HTMLElement).closest(
            "button:not([data-hero-open-rule])",
          )
        ) {
          return;
        }
        onOpen();
      }}
    >
      <button
        type="button"
        className="peer sr-only"
        data-hero-open-rule=""
        onClick={(event) => {
          event.stopPropagation();
          onOpen();
        }}
      >
        {ariaLabel}
      </button>
      <Rule
        title={title}
        description={description}
        expanded
        size="M"
        interactive={false}
        hideCategoryAddButton
        backgroundColor="bg-[var(--color-surface-invert-brand-primary)]"
        className={`outline-2 -outline-offset-2 outline-transparent outline-solid [--rule-edge-space:var(--space-400)] [--rule-gap:var(--space-300)] [--rule-header:88px] [--rule-title-pad:var(--space-300)_var(--space-400)] hover:outline-[var(--color-border-invert-brand-primary)] peer-focus-visible:shadow-[var(--shadow-focus-default)] forced-colors:peer-focus-visible:outline-[Highlight] ${ruleClassName}`}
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
