"use client";

import type { CSSProperties, ReactNode } from "react";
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
  /**
   * Below `lg`, for library steps: the heading's first line starts 115 from the
   * top of the screen (93 on phones), and the options center in the space
   * between the heading and the footer when they fit.
   */
  centerUnderHeading?: boolean;
  /** With `centerUnderHeading`, a fixed space above the options instead of centering them. */
  optionsTop?: number | null;
}

/** Equal spaces above and under the options. The smallest ones also hold when the step scrolls. */
const CENTER_UNDER_HEADING_CLASS =
  "max-lg:flex-1 max-lg:gap-0 max-lg:pb-[var(--space-300)] max-lg:before:min-h-[var(--space-600)] max-lg:before:shrink-0 max-lg:after:min-h-[36px] md:max-lg:after:min-h-[var(--space-600)] max-lg:after:flex-[1_0_0px]";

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
  centerUnderHeading = false,
  optionsTop = null,
}: CreateFlowTwoColumnSelectShellProps) {
  const start = lgVerticalAlign !== "center";
  const centerHeading = lgVerticalAlign === "center-heading";

  return (
    <CreateFlowStepShell
      contentTopBelowMd={centerUnderHeading ? "none" : contentTopBelowMd}
      className={`${
        centerUnderHeading
          ? "max-lg:min-h-full pt-[27px] md:pt-[31px]"
          : start
            ? "md:pt-[28px]"
            : "md:my-auto md:pt-0 tall:lg:my-0"
      } lg:pt-0 tall:lg:h-full tall:lg:max-h-full tall:lg:min-h-0 tall:lg:flex-1 tall:lg:items-stretch tall:lg:self-stretch tall:lg:overflow-y-clip`}
    >
      <div
        className={`mx-auto flex w-full min-w-0 max-w-[704px] flex-col ${
          centerUnderHeading
            ? "max-lg:flex-1 lg:gap-[var(--space-600)]"
            : "gap-[var(--space-400)] md:gap-[var(--space-600)]"
        } lg:max-w-none lg:flex-row ${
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
          style={
            optionsTop === null
              ? undefined
              : ({ "--options-top": `${optionsTop}px` } as CSSProperties)
          }
          className={`relative -mx-1 flex w-auto min-w-0 flex-col items-start gap-[var(--space-800)] overflow-x-clip px-1 ${CREATE_FLOW_SCROLL_END_PAD_CLASS} ${CREATE_FLOW_SCROLL_REGION_CLASS} lg:flex-1 ${
            start ? "lg:pt-[var(--space-1000)]" : "lg:pt-[var(--space-1200)]"
          } tall:lg:max-h-full tall:lg:min-h-0 tall:lg:overflow-y-auto ${
            centerUnderHeading
              ? `${CENTER_UNDER_HEADING_CLASS} ${
                  optionsTop === null
                    ? "max-lg:before:flex-[1_0_0px]"
                    : "max-lg:before:h-[var(--options-top)]"
                }`
              : ""
          }`}
        >
          {children}
        </div>
      </div>
    </CreateFlowStepShell>
  );
}
