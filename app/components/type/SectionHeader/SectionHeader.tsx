"use client";

import { memo } from "react";

interface SectionHeaderProps {
  title: string;
  subtitle: string;
  className?: string;
}

/**
 * Figma: "Type / Section Header" (17411:10981). Stacked below 1024, then the
 * heading and its text take half the row each.
 */
const SectionHeader = memo<SectionHeaderProps>(
  ({ title, subtitle, className = "" }) => (
    <div
      className={`grid w-full gap-[var(--space-100)] lg:grid-cols-2 lg:items-baseline lg:gap-x-[var(--space-600)] ${className}`.trim()}
    >
      <h2 className="section-title text-[color:var(--color-content-default-primary)] lg:max-w-[571px]">
        {title}
      </h2>
      <p className="body-text text-[color:var(--color-content-default-tertiary)]">
        {subtitle}
      </p>
    </div>
  ),
);

SectionHeader.displayName = "SectionHeader";

export default SectionHeader;
