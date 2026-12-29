"use client";

import { memo } from "react";
import SectionMenu from "../../navigation/SectionMenu";
import type { SectionProps } from "./Section.types";

/**
 * Figma: **Section** (22002:30757) — vertical rail + category + stacked content
 * (typically **TextBlock** children inside Community Rule).
 */

const SECTION_LINE_COLOR = "var(--color-border-default-tertiary)";

const CATEGORY_CLASS =
  "text-medium-label text-[var(--color-content-invert-secondary,#1f1f1f)] shrink-0 w-full min-w-0";

function SectionView({
  categoryName,
  id,
  menuSections,
  children,
  className = "",
}: SectionProps) {
  return (
    <section
      id={id}
      className={`flex min-w-0 scroll-mt-16 items-stretch gap-3 ${className}`.trim()}
      style={{ gap: "12px" }}
      data-name="Section"
    >
      <div
        data-section-line
        className="w-px shrink-0 self-stretch"
        style={{ backgroundColor: SECTION_LINE_COLOR }}
        aria-hidden
      />
      <div
        className="flex min-w-0 flex-1 flex-col gap-4"
        style={{ gap: "16px" }}
      >
        {id && menuSections ? (
          <SectionMenu
            sections={menuSections}
            currentId={id}
            isHeading
            className="font-bricolage-grotesque text-x-small-heading text-[var(--color-content-invert-secondary)]"
          />
        ) : (
          <h2 className={`${CATEGORY_CLASS} m-0`}>{categoryName}</h2>
        )}
        <div className="flex min-w-0 flex-col gap-6">{children}</div>
      </div>
    </section>
  );
}

SectionView.displayName = "SectionView";

export default memo(SectionView);
