"use client";

import { memo } from "react";
import LayoutAccordion from "../../layout/Accordion";
import type { FaqAccordionViewProps } from "./Accordion.types";

function FaqAccordionView({
  title,
  items,
  headingId,
  id,
  className = "",
}: FaqAccordionViewProps) {
  return (
    <section
      id={id}
      data-figma-node="22130-889248"
      aria-labelledby={headingId}
      tabIndex={-1}
      className={`scroll-mt-28 bg-[var(--color-surface-default-secondary)] outline-none ${className}`.trim()}
    >
      <div className="page-container section-space heading-gap flex flex-col">
        <h2
          id={headingId}
          className="text-center font-bricolage-grotesque text-large-heading text-[var(--color-content-default-brand-primary)] lg:text-x-large-heading xl:text-xx-large-heading"
        >
          {title}
        </h2>
        <div className="page-measure">
          {items.map((item, index) => (
            <LayoutAccordion
              key={`${item.title}-${index}`}
              title={item.title}
              subhead={item.subhead}
              size="s"
              className="-mx-[var(--space-400)] lg:accordion-m xl:accordion-l"
              defaultOpen={index === 0}
            >
              {item.answer}
            </LayoutAccordion>
          ))}
        </div>
      </div>
    </section>
  );
}

FaqAccordionView.displayName = "FaqAccordionView";

export default memo(FaqAccordionView);
