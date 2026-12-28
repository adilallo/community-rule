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
   * From `lg`: `baseline` puts the first words of the options on the line of
   * the title; `start` starts a long list 40 under the top bar.
   */
  lgVerticalAlign?: "baseline" | "start";
  /** The wider gap under a title with no line of text under it. */
  hasWideGap?: boolean;
  /** Every option shows under a search box, so the title starts higher. */
  startsAtTop?: boolean;
  /**
   * For a heading that holds more than the step's title: the name it takes
   * focus under while it scrolls, in place of the title. The options then keep
   * room for their scrollbar, so a list that grows does not get narrower.
   */
  lgScrollHeaderLabel?: string;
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
const NO_SPACE_IN_LOCKUP_CLASS = "[&_:has(>h1)]:pt-0";

/**
 * Question beside its options: two halves from `lg`, stacked in the reading
 * measure below it. From `lg` the halves scroll apart from each other, unless
 * the window is too short to pin the footer.
 */
export function CreateFlowTwoColumnSelectShell({
  header,
  children,
  lgVerticalAlign = "baseline",
  hasWideGap = false,
  startsAtTop = false,
  lgScrollHeaderLabel,
}: CreateFlowTwoColumnSelectShellProps) {
  const [headerRef, cutOffTitle] = useTitleWhileCutOff();

  return (
    <CreateFlowStepShell
      titleStart={startsAtTop ? "high" : "standard"}
      hasOwnTopFromLg
      className="lg:pb-0 tall:lg:h-full tall:lg:max-h-full tall:lg:min-h-0 tall:lg:flex-1 tall:lg:items-stretch tall:lg:self-stretch tall:lg:overflow-y-clip"
    >
      <div
        className={`mx-auto flex w-full min-w-0 max-w-[704px] flex-col ${
          hasWideGap
            ? "gap-[var(--space-600)] md:gap-[var(--space-800)] lg:gap-[var(--space-600)]"
            : "gap-[var(--space-400)] md:gap-[var(--space-600)]"
        } lg:max-w-none lg:flex-row lg:items-stretch tall:lg:max-h-full tall:lg:min-h-0 tall:lg:flex-1 tall:lg:overflow-y-clip`}
      >
        <div
          ref={headerRef}
          // Safari gives the keyboard no way into a scrolling part without a
          // control in it.
          {...(cutOffTitle !== null
            ? {
                role: "group",
                "aria-label": lgScrollHeaderLabel ?? cutOffTitle,
                tabIndex: 0,
              }
            : {})}
          className={`flex w-full min-w-0 shrink-0 flex-col lg:flex-1 ${
            startsAtTop ? "lg:pt-[43px]" : "lg:pt-[111px]"
          } tall:lg:-mx-1 tall:lg:min-h-0 tall:lg:overflow-x-clip tall:lg:overflow-y-auto tall:lg:px-1 lg:pb-[var(--space-600)] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--color-gray-000)] ${CREATE_FLOW_SCROLL_REGION_CLASS}`}
        >
          <div
            className={`title-column flex w-full flex-col items-start gap-[var(--space-200)] ${NO_SPACE_IN_LOCKUP_CLASS}`}
          >
            {header}
          </div>
        </div>
        <div
          data-create-flow-keep-place-scroll
          className={`relative -mx-1 flex w-auto min-w-0 flex-col items-start gap-[var(--space-800)] overflow-x-clip px-1 max-lg:pb-0 ${
            lgVerticalAlign === "start"
              ? `lg:pt-[var(--space-1000)] ${CREATE_FLOW_SCROLL_END_PAD_CLASS}`
              : "pb-[var(--space-600)] lg:pt-[111px]"
          } ${CREATE_FLOW_SCROLL_REGION_CLASS} lg:flex-1 ${
            lgScrollHeaderLabel ? "tall:lg:[scrollbar-gutter:stable]" : ""
          } tall:lg:max-h-full tall:lg:min-h-0 tall:lg:overflow-y-auto`}
        >
          {lgVerticalAlign === "start" ? (
            children
          ) : (
            <div className="flex w-full min-w-0 lg:items-baseline">
              {/* An empty line of the title's size. The title itself is in the
                  other half, which scrolls, so nothing can line up with it. */}
              <span
                aria-hidden="true"
                className="hidden w-0 shrink-0 font-bricolage-grotesque text-x-large-heading lg:block"
              >
                {"\u200b"}
              </span>
              <div className="flex min-w-0 flex-1 flex-col items-start gap-[var(--space-800)]">
                {children}
              </div>
            </div>
          )}
        </div>
      </div>
    </CreateFlowStepShell>
  );
}
