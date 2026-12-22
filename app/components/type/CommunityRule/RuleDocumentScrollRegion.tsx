"use client";

import type { HTMLAttributes, ReactNode } from "react";

/**
 * Named, keyboard-focusable scrollport for a finished Rule so Page Down,
 * Space, arrows and End work once the region is focused (WCAG 2.1.1).
 * Leave first focus on skip-to-content / the page title; Tab or click
 * focuses this region and shows the focus-visible ring.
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
      className={`outline-none focus-visible:shadow-[var(--shadow-focus-default)] ${className ?? ""}`.trim()}
    >
      {children}
    </div>
  );
}
