"use client";

import type { ReactNode } from "react";
import { useCenterInCreateFlowMain } from "../hooks/useCenterInCreateFlowMain";
import { CreateFlowStepShell } from "./CreateFlowStepShell";

interface CreateFlowDeckShellProps {
  header: ReactNode;
  /** Every card shows under a search box, which must not move with the results. */
  startsAtTop?: boolean;
  children: ReactNode;
}

/**
 * Figma: "Flow — Compact Card Stack" (20246:15828). Heading in the reading
 * measure above a deck that runs all 12 columns. The heading starts at one
 * height on every deck, 93 from the top of the screen on phones and 115 from
 * `md`. The deck sits in the middle between it and the footer when it fits,
 * otherwise the whole step scrolls.
 */
export function CreateFlowDeckShell({
  header,
  startsAtTop = false,
  children,
}: CreateFlowDeckShellProps) {
  const [deckRef, centeredLower] = useCenterInCreateFlowMain<HTMLDivElement>();
  const lower = startsAtTop ? null : centeredLower;

  let end = "";
  let middle = "";
  if (lower === null) {
    end = "pb-[var(--space-2400)]";
  } else if (lower === undefined) {
    // Sent by the server: a deck on a phone is always too tall to center. The
    // space below the deck makes up for the gap above it.
    end = "max-md:pb-[var(--space-2400)] md:self-stretch";
    middle =
      "md:flex md:flex-1 md:flex-col md:justify-center md:pb-[var(--space-800)] lg:pb-[var(--space-1200)]";
  }

  return (
    <CreateFlowStepShell className={`pt-[39px] md:pt-[43px] ${end}`}>
      <div className="flex w-full min-w-0 flex-1 flex-col gap-[var(--space-600)] md:gap-[var(--space-800)] lg:gap-[var(--space-1200)]">
        <div className="page-measure">{header}</div>
        <div
          ref={deckRef}
          style={{ marginTop: lower ?? undefined }}
          className={`w-full min-w-0 ${middle}`.trimEnd()}
        >
          {children}
        </div>
      </div>
    </CreateFlowStepShell>
  );
}
