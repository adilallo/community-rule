"use client";

import { useCallback, useState, type ReactNode } from "react";
import { CreateFlowStepShell } from "./CreateFlowStepShell";
import {
  CREATE_FLOW_SCROLL_END_PAD_CLASS,
  CREATE_FLOW_SCROLL_REGION_CLASS,
} from "./createFlowLayoutTokens";

interface CreateFlowTwoColumnSelectShellProps {
  header: ReactNode;
  children: ReactNode;
  /**
   * `center` is for a question: title and options stand in the middle of the
   * step, and from `lg` the first words of both share a line. `start` keeps the
   * title at its height and, from `lg`, starts a long list 40 under the top bar.
   */
  lgVerticalAlign?: "center" | "start";
  /** The wider gap under a title with no line of text under it. */
  hasWideGap?: boolean;
}

/** The title inside an element while that holds more than it can show. */
function useTitleWhileCutOff(): [
  (_element: HTMLElement | null) => (() => void) | undefined,
  string | null,
] {
  const [title, setTitle] = useState<string | null>(null);
  const ref = useCallback((element: HTMLElement | null) => {
    if (!element || typeof ResizeObserver === "undefined") return undefined;
    const measure = () =>
      setTitle(
        getComputedStyle(element).overflowY === "auto" &&
          element.scrollHeight > element.clientHeight
          ? (element.querySelector("h1")?.textContent ?? "")
          : null,
      );
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    for (const child of element.children) observer.observe(child);
    return () => observer.disconnect();
  }, []);
  return [ref, title];
}

/** A lockup's own space above its title would add to the height the step sets. */
const TITLE_COLUMN_CLASS =
  "title-column flex w-full flex-col items-start gap-[var(--space-200)] [&_:has(>h1)]:pt-0";

const COLUMNS_CLASS =
  "mx-auto flex w-full min-w-0 max-w-[704px] flex-col lg:max-w-none lg:flex-row";
const gapClass = (isWide = false) =>
  isWide
    ? "gap-[var(--space-600)] md:gap-[var(--space-800)] lg:gap-[var(--space-600)]"
    : "gap-[var(--space-400)] md:gap-[var(--space-600)]";

/** From `lg` the halves scroll apart from each other. */
function TwoColumnsFromTop({
  header,
  children,
  hasWideGap,
}: Omit<CreateFlowTwoColumnSelectShellProps, "lgVerticalAlign">) {
  const [headerRef, cutOffTitle] = useTitleWhileCutOff();

  return (
    <CreateFlowStepShell
      hasOwnTopFromLg
      className="lg:pb-0 tall:lg:h-full tall:lg:max-h-full tall:lg:min-h-0 tall:lg:flex-1 tall:lg:items-stretch tall:lg:self-stretch tall:lg:overflow-y-clip"
    >
      <div
        className={`${COLUMNS_CLASS} ${gapClass(hasWideGap)} lg:items-stretch tall:lg:max-h-full tall:lg:min-h-0 tall:lg:flex-1 tall:lg:overflow-y-clip`}
      >
        <div
          ref={headerRef}
          // Safari gives the keyboard no way into a scrolling part without a
          // control in it.
          {...(cutOffTitle !== null
            ? {
                role: "group",
                "aria-label": cutOffTitle,
                tabIndex: 0,
              }
            : {})}
          className={`flex w-full min-w-0 shrink-0 flex-col lg:flex-1 lg:pt-[111px] tall:lg:-mx-1 tall:lg:min-h-0 tall:lg:overflow-x-clip tall:lg:overflow-y-auto tall:lg:px-1 lg:pb-[var(--space-600)] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--color-gray-000)] ${CREATE_FLOW_SCROLL_REGION_CLASS}`}
        >
          <div className={TITLE_COLUMN_CLASS}>{header}</div>
        </div>
        <div
          data-create-flow-keep-place-scroll
          className={`relative -mx-1 flex w-auto min-w-0 flex-col items-start gap-[var(--space-800)] overflow-x-clip px-1 max-lg:pb-0 lg:pt-[var(--space-1000)] ${CREATE_FLOW_SCROLL_END_PAD_CLASS} ${CREATE_FLOW_SCROLL_REGION_CLASS} lg:flex-1 tall:lg:max-h-full tall:lg:min-h-0 tall:lg:overflow-y-auto`}
        >
          {children}
        </div>
      </div>
    </CreateFlowStepShell>
  );
}

/**
 * From `lg` title and options scroll as one, or they could not share a line and
 * a middle. The title stops where it stood as the step opened and the options go
 * by it. Until the shell has set that place, a stop would push the title down.
 */
function CenteredColumns({
  header,
  children,
  hasWideGap,
}: Omit<CreateFlowTwoColumnSelectShellProps, "lgVerticalAlign">) {
  return (
    <div
      data-create-flow-keep-place-scroll
      className={`max-lg:contents lg:w-full lg:min-w-0 tall:lg:h-full tall:lg:overflow-x-clip tall:lg:overflow-y-auto ${CREATE_FLOW_SCROLL_REGION_CLASS}`}
    >
      <CreateFlowStepShell titleStart="centered">
        <div
          className={`${COLUMNS_CLASS} ${gapClass(hasWideGap)} lg:items-baseline`}
        >
          <div className="w-full min-w-0 shrink-0 lg:flex-1 tall:lg:sticky tall:lg:top-[var(--create-flow-title-space,auto)]">
            <div className={`${TITLE_COLUMN_CLASS} lg:[&_:has(>h1)]:pb-0`}>
              {header}
            </div>
          </div>
          <div className="flex w-full min-w-0 flex-col items-start gap-[var(--space-800)] lg:flex-1">
            {children}
          </div>
        </div>
      </CreateFlowStepShell>
    </div>
  );
}

/**
 * Question beside its options: two halves from `lg`, stacked in the reading
 * measure below it. Where the window is too short to pin the footer, the page
 * scrolls and not a half.
 */
export function CreateFlowTwoColumnSelectShell({
  lgVerticalAlign = "center",
  ...columns
}: CreateFlowTwoColumnSelectShellProps) {
  return lgVerticalAlign === "start" ? (
    <TwoColumnsFromTop {...columns} />
  ) : (
    <CenteredColumns {...columns} />
  );
}
