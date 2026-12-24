"use client";

import type { TagVariant, TagViewProps } from "./Tag.types";

const VARIANT: Record<TagVariant, string> = {
  recommended:
    "bg-[var(--color-surface-invert-brand-accent)] text-[color:var(--color-content-invert-brand-primary)]",
  selected:
    "bg-[var(--color-surface-default-tertiary)] text-[color:var(--tag-label,var(--color-gray-000))]",
  outline:
    "border border-solid border-[var(--color-content-invert-primary)] px-[3px] py-px text-[color:var(--color-content-invert-primary)]",
};

export function TagView({ variant, children, className }: TagViewProps) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-[2px] text-xx-small-label uppercase tracking-[0.2px] ${
        variant === "outline"
          ? ""
          : "px-[var(--space-100)] py-[var(--space-050)]"
      } ${VARIANT[variant]} ${className}`}
      role={variant === "outline" ? undefined : "status"}
    >
      {children}
    </span>
  );
}
