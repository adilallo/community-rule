"use client";

import {
  useCallback,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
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
   * `center` centers both halves, and below `lg` the step as a whole.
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
  /**
   * For a `start` heading with more under it than a short window can hold. From
   * `lg` it then scrolls apart from the options, and takes focus under this
   * name while it does.
   */
  lgScrollHeaderLabel?: string;
  /** With `center`: the height of the errors shown now, as in `CreateFlowStepShell`. */
  errorHeight?: string;
}

/** Whether an element holds more than it can show, kept up to date. */
function useOverflowsY(): [
  (_element: HTMLElement | null) => (() => void) | undefined,
  boolean,
] {
  const [overflows, setOverflows] = useState(false);
  const ref = useCallback((element: HTMLElement | null) => {
    if (!element || typeof ResizeObserver === "undefined") return undefined;
    const measure = () =>
      setOverflows(
        getComputedStyle(element).overflowY === "auto" &&
          element.scrollHeight > element.clientHeight,
      );
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    for (const child of element.children) observer.observe(child);
    return () => observer.disconnect();
  }, []);
  return [ref, overflows];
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
  lgScrollHeaderLabel,
  errorHeight,
}: CreateFlowTwoColumnSelectShellProps) {
  const [headerRef, headerOverflows] = useOverflowsY();
  const headerScrolls = lgScrollHeaderLabel !== undefined;
  const start = lgVerticalAlign !== "center";
  const centerHeading = lgVerticalAlign === "center-heading";

  return (
    <CreateFlowStepShell
      centered={!start}
      errorHeight={errorHeight}
      contentTopBelowMd={centerUnderHeading ? "none" : contentTopBelowMd}
      className={`${
        centerUnderHeading
          ? "max-lg:min-h-full pt-[27px] md:pt-[31px]"
          : start
            ? "md:pt-[28px]"
            : "tall:lg:before:hidden tall:lg:after:hidden"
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
          ref={headerScrolls ? headerRef : undefined}
          {...(headerScrolls && headerOverflows
            ? { role: "group", "aria-label": lgScrollHeaderLabel, tabIndex: 0 }
            : {})}
          className={`flex w-full min-w-0 shrink-0 flex-col lg:flex-1 ${
            start ? "lg:pt-[28px]" : ""
          } ${
            headerScrolls
              ? `tall:lg:-mx-1 tall:lg:min-h-0 tall:lg:overflow-x-clip tall:lg:overflow-y-auto tall:lg:px-1 tall:lg:pb-[var(--space-600)] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--color-gray-000)] ${CREATE_FLOW_SCROLL_REGION_CLASS}`
              : ""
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
          className={`relative -mx-1 flex w-auto min-w-0 flex-col items-start gap-[var(--space-800)] overflow-x-clip px-1 ${
            start
              ? CREATE_FLOW_SCROLL_END_PAD_CLASS
              : "tall:lg:py-[var(--space-1200)]"
          } ${CREATE_FLOW_SCROLL_REGION_CLASS} lg:flex-1 ${
            start ? "lg:pt-[var(--space-1000)]" : ""
          } ${
            headerScrolls ? "tall:lg:[scrollbar-gutter:stable]" : ""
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
