import type { ReactNode } from "react";
import { CREATE_FLOW_STARTS_AT_TOP_CLASS } from "./createFlowLayoutTokens";
import { CreateFlowStepShell } from "./CreateFlowStepShell";

interface CreateFlowDeckShellProps {
  header: ReactNode;
  /** Every card shows under a search box, which must not move with the results. */
  startsAtTop?: boolean;
  children: ReactNode;
}

/**
 * Figma: "Flow — Compact Card Stack" (20246:15828). Heading in the reading
 * measure above a deck that runs all 12 columns, centered together.
 */
export function CreateFlowDeckShell({
  header,
  startsAtTop = false,
  children,
}: CreateFlowDeckShellProps) {
  return (
    <CreateFlowStepShell
      centered
      titleSpace="deck"
      className={startsAtTop ? CREATE_FLOW_STARTS_AT_TOP_CLASS : ""}
    >
      <div
        data-create-flow-deck
        className="flex w-full min-w-0 flex-col gap-[var(--space-600)] md:gap-[var(--space-800)] lg:gap-[var(--space-1200)]"
      >
        <div className="page-measure">{header}</div>
        <div className="w-full min-w-0">{children}</div>
      </div>
    </CreateFlowStepShell>
  );
}
