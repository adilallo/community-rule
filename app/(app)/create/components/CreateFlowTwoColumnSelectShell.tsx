"use client";

import { useCallback, useState, type ReactNode } from "react";
import {
  CreateFlowStepShell,
  type CreateFlowContentTopBelowMd,
  type CreateFlowTitleSpace,
} from "./CreateFlowStepShell";
import {
  CREATE_FLOW_SCROLL_END_PAD_CLASS,
  CREATE_FLOW_SCROLL_REGION_CLASS,
  CREATE_FLOW_STARTS_AT_TOP_CLASS,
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
  /** Centers the heading and the options together while they are stacked, below `lg`. */
  centeredBelowLg?: boolean;
  /** With `centeredBelowLg`: the space above the title that counts as content. */
  titleSpace?: CreateFlowTitleSpace;
  /** With `centeredBelowLg`, for options that change height as someone searches them. */
  startsAtTop?: boolean;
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

/**
 * Two spaces and not `justify-center`, which would cut off the top of a tall
 * title. The step gives up height to a message above the footer, and the space
 * above the title starts with that height, or the title would move up.
 */
const CENTERED_HEADING_CLASS =
  "tall:lg:before:flex-[1_1_var(--create-flow-notices-height,0px)] tall:lg:after:flex-[1_1_0px]";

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
  centeredBelowLg = false,
  titleSpace,
  startsAtTop = false,
  lgScrollHeaderLabel,
  errorHeight,
}: CreateFlowTwoColumnSelectShellProps) {
  const [headerRef, headerOverflows] = useOverflowsY();
  const headerScrolls = lgScrollHeaderLabel !== undefined;
  const start = lgVerticalAlign !== "center";
  const centerHeading = lgVerticalAlign === "center-heading";

  return (
    <CreateFlowStepShell
      centered={!start || centeredBelowLg}
      titleSpace={titleSpace}
      errorHeight={errorHeight}
      contentTopBelowMd={contentTopBelowMd}
      className={`${
        centeredBelowLg
          ? `lg:before:hidden lg:after:hidden ${startsAtTop ? CREATE_FLOW_STARTS_AT_TOP_CLASS : ""}`
          : start
            ? "md:pt-[28px]"
            : "tall:lg:before:hidden tall:lg:after:hidden"
      } lg:pt-0 tall:lg:h-full tall:lg:max-h-full tall:lg:min-h-0 tall:lg:flex-1 tall:lg:items-stretch tall:lg:self-stretch tall:lg:overflow-y-clip`}
    >
      <div
        className={`mx-auto flex w-full min-w-0 max-w-[704px] flex-col ${
          centeredBelowLg
            ? "gap-[var(--space-600)] md:gap-[var(--space-800)] lg:gap-[var(--space-600)]"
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
              ? `tall:lg:min-h-0 tall:lg:overflow-y-auto tall:lg:pb-[28px] ${CENTERED_HEADING_CLASS} ${CREATE_FLOW_SCROLL_REGION_CLASS}`
              : ""
          }`}
        >
          <div className="title-column flex w-full flex-col items-start gap-[var(--space-200)]">
            {header}
          </div>
        </div>
        <div
          data-create-flow-keep-place-scroll
          className={`relative -mx-1 flex w-auto min-w-0 flex-col items-start gap-[var(--space-800)] overflow-x-clip px-1 ${
            start
              ? CREATE_FLOW_SCROLL_END_PAD_CLASS
              : "tall:lg:py-[var(--space-1200)]"
          } ${CREATE_FLOW_SCROLL_REGION_CLASS} lg:flex-1 ${
            start ? "lg:pt-[var(--space-1000)]" : ""
          } ${
            headerScrolls ? "tall:lg:[scrollbar-gutter:stable]" : ""
          } tall:lg:max-h-full tall:lg:min-h-0 tall:lg:overflow-y-auto ${
            centeredBelowLg ? "max-lg:pb-0" : ""
          }`}
        >
          {children}
        </div>
      </div>
    </CreateFlowStepShell>
  );
}
