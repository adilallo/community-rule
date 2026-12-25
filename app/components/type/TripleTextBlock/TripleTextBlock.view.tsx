"use client";

import { memo } from "react";
import CreateRuleButton from "../../buttons/CreateRuleButton";
import ContentLockup from "../ContentLockup";
import type { TripleTextBlockViewProps } from "./TripleTextBlock.types";

/** Figma: "Section / Triple Text Block" (22085-860414) */
function TripleTextBlockView({
  title = "",
  columns,
  ctaText,
  ctaHref,
  headingId,
  className = "",
}: TripleTextBlockViewProps) {
  const sectionTitle = title.trim();

  return (
    <section
      data-figma-node="22085-860414"
      aria-labelledby={sectionTitle ? headingId : undefined}
      className={`bg-[var(--color-surface-default-primary)] ${className}`.trim()}
    >
      <div className="page-container section-space heading-gap flex flex-col items-start lg:items-center">
        {sectionTitle ? (
          <h2
            id={headingId}
            className="w-full font-bricolage-grotesque text-medium-heading text-[color:var(--color-content-default-primary)] md:text-large-heading lg:max-w-[693px] lg:text-center lg:text-x-large-heading xl:max-w-none xl:text-xx-large-heading"
          >
            {sectionTitle}
          </h2>
        ) : null}
        <div className="flex w-full flex-col gap-[var(--space-1200)] lg:flex-row lg:gap-[var(--space-600)]">
          {columns.map(({ title: columnTitle, description, descriptionSecondary }) => (
            <article key={columnTitle} className="min-w-0 lg:flex-1">
              <ContentLockup
                headingLevel="h3"
                title={columnTitle}
                description={[description, descriptionSecondary]
                  .filter(Boolean)
                  .join("\n\n")}
                className="md:content-lockup-l lg:content-lockup-s xl:content-lockup-l"
              />
            </article>
          ))}
        </div>
        {ctaText ? (
          <CreateRuleButton
            buttonType="outline"
            size="large"
            href={ctaHref}
            className="xl:button-xl"
          >
            {ctaText}
          </CreateRuleButton>
        ) : null}
      </div>
    </section>
  );
}

TripleTextBlockView.displayName = "TripleTextBlockView";

export default memo(TripleTextBlockView);
