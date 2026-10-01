"use client";

import type { ReactNode } from "react";
import {
  CreateFlowStepShell,
  type CreateFlowContentTopBelowMd,
} from "./CreateFlowStepShell";
import {
  CREATE_FLOW_MD_UP_COLUMN_MAX_CLASS,
  CREATE_FLOW_SCROLL_END_PAD_CLASS,
  CREATE_FLOW_SCROLL_REGION_CLASS,
  CREATE_FLOW_TWO_COLUMN_MAX_WIDTH_CLASS,
} from "./createFlowLayoutTokens";

export type CreateFlowSelectShellLgVerticalAlign = "center" | "start";

interface CreateFlowTwoColumnSelectShellProps {
  header: ReactNode;
  children: ReactNode;
  /**
   * Top padding below create-flow chrome. Select steps use `space-1400`; right-rail uses `space-800`
   * (Figma Flow — Right Rail).
   */
  contentTopBelowMd?: CreateFlowContentTopBelowMd;
  /**
   * At `lg+`, layout variant: `"center"` = vertically centered pair (community size/structure).
   * `"start"` = full-height split with a scrollable right column (core values, method cards,
   * right-rail). Both columns stretch so the left lockup stays in one place when the right
   * list grows (Figma Flow — Right Rail / Expanded Card Stack). The lockup is centered in
   * the left pane; `items-start` on the row would let the title track card-stack height.
   */
  lgVerticalAlign?: CreateFlowSelectShellLgVerticalAlign;
}

/**
 * Question-and-options layout for create-flow select steps (community size/structure,
 * core values, stakeholders), method-card steps, and {@link DecisionApproachesScreen}.
 * Below `lg` (1024px), one column uses available width and main scrolls.
 * At `lg+`, static header column + scrollable options column (`min-h-0` + overflow).
 */
export function CreateFlowTwoColumnSelectShell({
  header,
  children,
  contentTopBelowMd = "space-1400",
  lgVerticalAlign = "center",
}: CreateFlowTwoColumnSelectShellProps) {
  /** `stretch` is required for `min-h-0` + `overflow-y-auto` on the right column. */
  const rowLgCrossAlignClass =
    lgVerticalAlign === "start" ? "lg:items-stretch" : "lg:items-center";

  return (
    <CreateFlowStepShell
      variant="centeredNarrow"
      contentTopBelowMd={contentTopBelowMd}
      className={
        /* Below `lg`: natural height — same as legacy select screens (main scrolls). */
        /* At `lg+`: fill main + clip so only the right column scrolls (CompletedScreen pattern). */
        "w-full min-w-0 max-lg:flex-none lg:min-h-0 lg:h-full lg:max-h-full lg:flex-1 lg:overflow-hidden lg:items-stretch lg:self-stretch"
      }
    >
      <div
        className={
          "flex w-full min-w-0 flex-col items-start gap-[var(--measures-spacing-400,16px)] " +
          "max-lg:flex-none lg:max-h-full lg:min-h-0 lg:flex-1 lg:flex-row lg:flex-nowrap " +
          `${rowLgCrossAlignClass} lg:justify-center lg:gap-[var(--measures-spacing-1200,48px)] lg:overflow-hidden ${CREATE_FLOW_TWO_COLUMN_MAX_WIDTH_CLASS}`
        }
      >
        <div
          className={
            `flex w-full min-w-0 shrink-0 flex-col items-start gap-[var(--measures-spacing-200,8px)] ` +
            `lg:flex-1 lg:justify-center lg:py-[12px] ${CREATE_FLOW_MD_UP_COLUMN_MAX_CLASS}`
          }
        >
          {header}
        </div>
        <div
          className={
            `relative flex w-full min-w-0 flex-col items-start gap-[var(--measures-spacing-800,32px)] ` +
            `overflow-x-hidden lg:min-h-0 lg:flex-1 lg:overflow-y-auto ${CREATE_FLOW_SCROLL_END_PAD_CLASS} ` +
            `${CREATE_FLOW_SCROLL_REGION_CLASS} ${CREATE_FLOW_MD_UP_COLUMN_MAX_CLASS}`
          }
        >
          {children}
        </div>
      </div>
    </CreateFlowStepShell>
  );
}
