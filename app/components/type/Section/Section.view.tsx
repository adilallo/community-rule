"use client";

import { memo } from "react";
import type { SectionProps } from "./Section.types";

/**
 * Figma: **Section** (22002:30757) — vertical rail + category + stacked content
 * (typically **TextBlock** children inside Community Rule).
 */

const SECTION_LINE_COLOR = "var(--color-border-default-tertiary, #464646)";

const CATEGORY_CLASS =
  "text-medium-label text-[var(--color-content-invert-secondary,#1f1f1f)] shrink-0 w-full min-w-0";

function SectionView({
  categoryName,
  showRail = true,
  id,
  children,
  className = "",
}: SectionProps) {
  const inner = (
    <div className="flex min-w-0 flex-1 flex-col gap-4" style={{ gap: "16px" }}>
      <h2 className={`${CATEGORY_CLASS} m-0`}>{categoryName}</h2>
      <div className="flex min-w-0 flex-col gap-6">{children}</div>
    </div>
  );

  if (!showRail) {
    return (
      <section
        id={id}
        className={`flex min-w-0 scroll-mt-[var(--space-600)] flex-col ${className}`.trim()}
        data-name="Section"
      >
        {inner}
      </section>
    );
  }

  return (
    <section
      id={id}
      className={`flex min-w-0 scroll-mt-[var(--space-600)] items-stretch gap-3 ${className}`.trim()}
      style={{ gap: "12px" }}
      data-name="Section"
    >
      <div
        className="w-px shrink-0 self-stretch"
        style={{ backgroundColor: SECTION_LINE_COLOR }}
        aria-hidden
      />
      {inner}
    </section>
  );
}

SectionView.displayName = "SectionView";

export default memo(SectionView);
