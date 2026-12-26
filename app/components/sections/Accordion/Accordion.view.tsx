"use client";

import { memo } from "react";
import LayoutAccordion from "../../layout/Accordion";
import type { FaqAccordionViewProps } from "./Accordion.types";

const LAYOUT_CLASSES = {
  centered: {
    section: "bg-[var(--color-surface-default-secondary)]",
    inner: "heading-gap flex flex-col max-md:gap-[var(--space-400)]",
    heading:
      "text-center text-medium-heading text-[var(--color-content-default-brand-primary)] md:text-large-heading lg:text-x-large-heading xl:text-xx-large-heading",
    intro: "",
    rows: "page-measure",
    row: "lg:accordion-m xl:accordion-l",
  },
  split: {
    section: "",
    inner: "page-cols gap-y-[var(--space-600)] md:gap-y-[var(--space-800)]",
    heading:
      "text-medium-heading text-[var(--color-content-default-primary)] md:text-large-heading",
    // Lines the heading up with the first row's title.
    intro: "lg:pt-[29px]",
    rows: "col-span-full border-t border-[var(--color-border-default-tertiary)] lg:col-span-8",
    row: "md:accordion-m",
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
        <div
          className={`col-span-full flex flex-col gap-[var(--space-300)] lg:col-span-4 ${classes.intro}`}
        >
          <h2
            id={headingId}
            tabIndex={-1}
            className={`scroll-mt-6 font-bricolage-grotesque outline-none ${classes.heading}`}
          >
            {title}
          </h2>
          {lead ? (
            <p className="max-w-[620px] text-medium-paragraph text-[var(--color-content-default-primary)] md:text-large-paragraph">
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
              {layout === "split" ? (
                <div className="max-w-[560px]">{item.answer}</div>
              ) : (
                item.answer
              )}
            </LayoutAccordion>
          ))}
        </div>
      </div>
    </section>
  );
}

FaqAccordionView.displayName = "FaqAccordionView";

export default memo(FaqAccordionView);
