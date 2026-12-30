"use client";

import { memo } from "react";
import LayoutAccordion from "../../layout/Accordion";
import type { FaqAccordionViewProps } from "./Accordion.types";

const LAYOUT_CLASSES = {
  centered: {
    section: "bg-[var(--color-surface-default-secondary)]",
    inner: "heading-gap flex flex-col max-md:gap-[var(--space-400)]",
    heading: "text-center text-[var(--color-content-default-brand-primary)]",
    rows: "page-measure",
    row: "max-lg:[--accordion-title:14px] max-lg:[--accordion-title-line:18px] lg:accordion-m",
    answer: "body-text max-lg:small-text",
  },
  split: {
    section: "",
    inner:
      "page-cols gap-y-[var(--space-600)] md:gap-y-[var(--space-800)] lg:items-baseline",
    heading: "text-[var(--color-content-default-primary)]",
    rows: "col-span-full border-t border-[var(--color-border-default-tertiary)] lg:col-span-8",
    row: "max-md:[--accordion-title:14px] max-md:[--accordion-title-line:18px] md:accordion-m",
    answer: "body-text max-md:small-text",
  },
};

function FaqAccordionView({
  title,
  lead,
  items,
  layout = "centered",
  firstOpen = true,
  headingId,
  className = "",
}: FaqAccordionViewProps) {
  const classes = LAYOUT_CLASSES[layout];
  return (
    <section
      data-figma-node="22130-889248"
      aria-labelledby={headingId}
      className={`${classes.section} ${className}`.trim()}
    >
      <div className={`page-container section-space ${classes.inner}`}>
        <div className="col-span-full flex flex-col gap-[var(--space-300)] lg:col-span-4">
          <h2
            id={headingId}
            tabIndex={-1}
            className={`section-title scroll-mt-6 outline-none ${classes.heading}`}
          >
            {title}
          </h2>
          {lead ? (
            <p className="body-text text-[var(--color-content-default-primary)]">
              {lead}
            </p>
          ) : null}
        </div>
        <div className={classes.rows}>
          {items.map((item, index) => (
            <LayoutAccordion
              key={`${item.title}-${index}`}
              title={item.title}
              subhead={item.subhead}
              size="s"
              className={`-mx-[var(--space-400)] ${classes.row}`}
              defaultOpen={firstOpen && index === 0}
            >
              <div className={classes.answer}>{item.answer}</div>
            </LayoutAccordion>
          ))}
        </div>
      </div>
    </section>
  );
}

FaqAccordionView.displayName = "FaqAccordionView";

export default memo(FaqAccordionView);
