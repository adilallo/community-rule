"use client";

import { memo } from "react";

interface SectionHeaderProps {
  title: string;
  subtitle: string;
  /**
   * Rule Stack keeps the phone heading up to 639 and sets its phone text at
   * 14/20. Card Steps grows from 430 and keeps 18/24.
   */
  hasSmallPhoneText?: boolean;
  className?: string;
}

/**
 * Figma: "Type / Section Header" (17411:10981). Stacked below 1024, then the
 * heading and its text take half the row each.
 */
const SectionHeader = memo<SectionHeaderProps>(
  ({ title, subtitle, hasSmallPhoneText = false, className = "" }) => (
    <div
      className={`grid w-full gap-[var(--space-100)] lg:grid-cols-2 lg:items-baseline lg:gap-x-[var(--space-600)] ${className}`.trim()}
    >
      <h2
        className={`font-bricolage-grotesque text-medium-heading text-[color:var(--color-content-default-primary)] lg:max-w-[571px] xl:text-xx-large-heading ${
          hasSmallPhoneText ? "md:text-large-heading" : "sm:text-large-heading"
        }`}
      >
        {title}
      </h2>
      <p
        className={`text-[color:var(--color-content-default-tertiary)] xl:text-x-large-paragraph ${
          hasSmallPhoneText
            ? "text-small-paragraph md:text-large-paragraph"
            : "text-large-paragraph"
        }`}
      >
        {subtitle}
      </p>
    </div>
  ),
);

SectionHeader.displayName = "SectionHeader";

export default SectionHeader;
