"use client";

import type { ReactNode } from "react";
import { useCenterInCreateFlowMain } from "../hooks/useCenterInCreateFlowMain";
import { CreateFlowStepShell } from "./CreateFlowStepShell";

interface CreateFlowDeckShellProps {
  header: ReactNode;
  /** The recommended order is still loading. */
  busy?: boolean;
  /** Every card shows under a search box, which must not move with the results. */
  startsAtTop?: boolean;
  children: ReactNode;
}

/**
 * Figma: "Flow — Compact Card Stack" (20246:15828). Heading in the reading
 * measure above a deck that runs all 12 columns. The two sit in the middle
 * between the top bar and the footer when they fit, otherwise the whole step
 * scrolls from its top.
 */
export function CreateFlowDeckShell({
  header,
  busy = false,
  startsAtTop = false,
  children,
}: CreateFlowDeckShellProps) {
  const [groupRef, centeredTop] = useCenterInCreateFlowMain<HTMLDivElement>();
  const top = startsAtTop ? null : centeredTop;

  let place = "";
  if (top === null) {
    place =
      "pt-[44px] pb-[var(--space-2400)] md:pt-[36px] lg:pt-[var(--space-300)]";
  } else if (top === undefined) {
    // Sent by the server: a deck on a phone is always too tall to center.
    place = "max-md:pt-[44px] max-md:pb-[var(--space-2400)] md:my-auto";
  }

  return (
    <CreateFlowStepShell className={place}>
      <div
        ref={groupRef}
        style={{ marginTop: top ?? undefined }}
        className="flex w-full min-w-0 flex-col gap-[var(--space-600)] md:gap-[var(--space-800)] lg:gap-[var(--space-1200)]"
      >
        <div className="page-measure">{header}</div>
        <div className="w-full min-w-0" aria-busy={busy}>
          {children}
        </div>
      </div>
    </CreateFlowStepShell>
  );
}
