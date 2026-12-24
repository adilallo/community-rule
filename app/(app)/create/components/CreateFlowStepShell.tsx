"use client";

import type { ReactNode } from "react";

/** Top padding below the create-flow top nav, at every width (the name is legacy). */
export type CreateFlowContentTopBelowMd = "none" | "space-1400" | "space-800";

const contentTopBelowMdClass: Record<CreateFlowContentTopBelowMd, string> = {
  none: "",
  "space-1400": "pt-[var(--space-1400)]",
  "space-800": "pt-[var(--space-800)]",
};

interface CreateFlowStepShellProps {
  children: ReactNode;
  contentTopBelowMd?: CreateFlowContentTopBelowMd;
  className?: string;
}

/**
 * Page margins and content width for create-flow steps, from the shared page
 * grid (`page-container` in `app/tailwind.css`). `my-auto` centers a short
 * step and still lets a tall one scroll from its top.
 */
export function CreateFlowStepShell({
  children,
  contentTopBelowMd = "none",
  className = "",
}: CreateFlowStepShellProps) {
  return (
    <div
      className={`page-container flex min-w-0 shrink-0 flex-col items-center ${contentTopBelowMdClass[contentTopBelowMd]} ${className}`.trim()}
    >
      {children}
    </div>
  );
}
