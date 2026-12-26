"use client";

import type { IconViewProps } from "./Icon.types";

export function IconView({
  icon,
  title,
  description,
  className,
  interactive,
  layoutTitleId,
  onClick,
  onKeyDown,
}: IconViewProps) {
  const interactionClass = interactive
    ? "cursor-pointer transition-shadow duration-200 hover:shadow-lg focus-visible:outline-none focus-visible:shadow-[var(--shadow-focus-default)]"
    : "cursor-default";

  return (
    <div
      data-figma-node="22084-859659"
      className={`relative flex w-full min-w-0 flex-col md:max-lg:min-h-[350px] items-start justify-between gap-[var(--space-500)] border border-solid border-[var(--color-border-default-secondary)] bg-transparent p-[var(--space-500)] ${interactionClass} ${className}`}
      tabIndex={interactive ? 0 : undefined}
      role={interactive ? "button" : "article"}
      aria-label={interactive ? `${title}: ${description}` : undefined}
      aria-labelledby={interactive ? undefined : layoutTitleId}
      onClick={interactive ? onClick : undefined}
      onKeyDown={interactive ? onKeyDown : undefined}
    >
      {/* Icon */}
      <div className="flex h-9 w-9 shrink-0 items-center justify-center">
        {icon}
      </div>

      {/* Title — Figma XX Large / Label (32 / 36) */}
      <h3
        id={interactive ? undefined : layoutTitleId}
        className="w-full wrap-anywhere text-left text-xx-large-label lg:max-lg2:text-[28px] lg:max-lg2:leading-[32px] text-[var(--color-content-default-primary)]"
      >
        {title}
      </h3>

      <p className="w-full text-left text-x-small-paragraph text-[var(--color-content-default-primary)]">
        {description}
      </p>
    </div>
  );
}
