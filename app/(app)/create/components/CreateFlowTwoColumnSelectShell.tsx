"use client";

import type { ReactNode } from "react";
import {
  CreateFlowStepShell,
  type CreateFlowContentTopBelowMd,
} from "./CreateFlowStepShell";
import {
  CREATE_FLOW_SCROLL_END_PAD_CLASS,
  CREATE_FLOW_SCROLL_REGION_CLASS,
} from "./createFlowLayoutTokens";

interface CreateFlowTwoColumnSelectShellProps {
  header: ReactNode;
  children: ReactNode;
  contentTopBelowMd?: CreateFlowContentTopBelowMd;
  /**
   * `start` keeps the heading at the top beside a scrolling list;
   * `center-heading` centers it there while the list still starts at the top;
   * `center` centers both halves on short steps.
   */
  lgVerticalAlign?: "center" | "center-heading" | "start";
}

/**
 * Question beside its options: two halves from `lg`, stacked in the reading
 * measure below it. From `lg` only the options scroll, unless the window is
 * too short to pin the footer.
 */
export function CreateFlowTwoColumnSelectShell({
  header,
  children,
  contentTopBelowMd = "space-1400",
  lgVerticalAlign = "center",
}: CreateFlowTwoColumnSelectShellProps) {
  const start = lgVerticalAlign !== "center";
  const centerHeading = lgVerticalAlign === "center-heading";

  return (
    <CreateFlowStepShell
      contentTopBelowMd={contentTopBelowMd}
      className={`${start ? "md:pt-[28px]" : "md:my-auto md:pt-0 tall:lg:my-0"} lg:pt-0 tall:lg:h-full tall:lg:max-h-full tall:lg:min-h-0 tall:lg:flex-1 tall:lg:items-stretch tall:lg:self-stretch tall:lg:overflow-y-clip`}
    >
      <div
        className={`mx-auto flex w-full min-w-0 max-w-[704px] flex-col gap-[var(--space-400)] md:gap-[var(--space-600)] lg:max-w-none lg:flex-row ${
          start ? "lg:items-stretch" : "lg:items-center"
        } tall:lg:max-h-full tall:lg:min-h-0 tall:lg:flex-1 tall:lg:overflow-y-clip`}
      >
        <div
          className={`flex w-full min-w-0 shrink-0 flex-col lg:flex-1 ${
            start ? "lg:pt-[28px]" : ""
          } ${
            centerHeading
              ? `tall:lg:min-h-0 tall:lg:overflow-y-auto tall:lg:pb-[28px] ${CREATE_FLOW_SCROLL_REGION_CLASS}`
              : ""
          }`}
        >
          {/* Auto margins, not `justify-center`, which would cut off the top of a tall heading. */}
          <div
            className={`title-column flex w-full flex-col items-start gap-[var(--space-200)] ${
              centerHeading ? "tall:lg:my-auto" : ""
            }`}
          >
            {header}
          </div>
        </div>
        <div
          data-create-flow-keep-place-scroll
          className={`relative -mx-1 flex w-auto min-w-0 flex-col items-start gap-[var(--space-800)] overflow-x-clip px-1 ${CREATE_FLOW_SCROLL_END_PAD_CLASS} ${CREATE_FLOW_SCROLL_REGION_CLASS} lg:flex-1 ${
            start ? "lg:pt-[var(--space-1000)] tall:lg:[scrollbar-gutter:stable]" : "lg:pt-[var(--space-1200)]"
          } tall:lg:max-h-full tall:lg:min-h-0 tall:lg:overflow-y-auto`}
        >
          {children}
        </div>
      </div>
    </CreateFlowStepShell>
  );
}
