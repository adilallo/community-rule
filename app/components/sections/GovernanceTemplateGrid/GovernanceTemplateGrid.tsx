"use client";

import Image from "next/image";
import Rule from "../../cards/Rule";
import type { RuleProps } from "../../cards/Rule/Rule.types";
import { getAssetPath } from "../../../../lib/assetUtils";
import type { TemplateGridCardEntry } from "../../../../lib/templates/templateGridPresentation";

export interface GovernanceTemplateGridProps {
  entries: TemplateGridCardEntry[];
  /**
   * Real navigation target per card. Cards render as anchors so they are
   * keyboard-focusable and work in a new tab.
   */
  hrefForTemplate: (_slug: string) => string;
  /** Fetch a template's page only when its card is reached. */
  prefetchOnReach?: RuleProps["prefetchOnReach"];
  /** Optional side effects on activate (analytics, draft reset). */
  onTemplateClick?: (_slug: string) => void;
  /** `h2` on a page where the cards come right under its title. */
  titleAs?: RuleProps["titleAs"];
  /**
   * The line with the group size under each name.
   * @default true
   */
  hasSize?: boolean;
  className?: string;
}

/** Two cards across from 640, large cards from 1024. */
export function GovernanceTemplateGrid({
  entries,
  hrefForTemplate,
  prefetchOnReach,
  onTemplateClick,
  titleAs,
  hasSize = true,
  className = "",
}: GovernanceTemplateGridProps) {
  return (
    <div
      className={`grid grid-cols-1 gap-[var(--space-400)] md:grid-cols-2 md:gap-[var(--space-600)] ${className}`.trim()}
    >
      {entries.map((card) => (
        <Rule
          key={card.slug}
          title={card.title}
          description={card.description}
          hasRecommendedTag={card.recommended === true}
          sizeLabel={hasSize ? card.size : undefined}
          size="M"
          titleAs={titleAs}
          className="h-full select-none lg:rule-l"
          icon={
            <Image
              src={getAssetPath(card.iconPath)}
              alt=""
              width={106}
              height={106}
              draggable={false}
              className="size-full"
            />
          }
          backgroundColor={card.backgroundColor}
          href={hrefForTemplate(card.slug)}
          prefetchOnReach={prefetchOnReach}
          onClick={
            onTemplateClick ? () => onTemplateClick(card.slug) : undefined
          }
        />
      ))}
    </div>
  );
}
