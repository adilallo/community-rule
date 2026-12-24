"use client";

import type { ReactNode } from "react";
import { CreateFlowStepShell } from "./CreateFlowStepShell";

interface CreateFlowDeckShellProps {
  header: ReactNode;
  /** The recommended order is still loading. */
  busy?: boolean;
  children: ReactNode;
}

/**
 * Figma: "Flow — Compact Card Stack" (20246:15828). Heading in the reading
 * measure above a deck that runs all 12 columns; the whole step scrolls.
 */
export function CreateFlowDeckShell({
  header,
  busy = false,
  children,
}: CreateFlowDeckShellProps) {
  return (
    <CreateFlowStepShell
      contentTopBelowMd="space-800"
      className="pb-[var(--space-2400)] md:pt-[var(--space-600)] lg:pt-0"
    >
      <div className="flex w-full min-w-0 flex-col gap-[var(--space-600)] md:gap-[var(--space-800)] lg:gap-[var(--space-1200)]">
        <div className="page-measure">{header}</div>
        <div className="w-full min-w-0" aria-busy={busy}>
          {children}
        </div>
      </div>
    </CreateFlowStepShell>
  );
}
