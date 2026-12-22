"use client";

import type { HTMLAttributes, ReactNode } from "react";

/**
 * Named, keyboard-focusable scrollport for a finished Rule so Page Down,
 * Space, arrows and End work from the page’s opening focus (WCAG 2.1.1).
 */
export function RuleDocumentScrollRegion({
  label,
  className,
  children,
  ...rest
}: {
  label: string;
  className?: string;
  children: ReactNode;
} & HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      {...rest}
      role="region"
      aria-label={label}
      tabIndex={0}
      autoFocus
      className={`outline-none focus-visible:shadow-[var(--shadow-focus-default)] ${className ?? ""}`.trim()}
    >
      {children}
    </div>
  );
}
