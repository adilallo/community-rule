"use client";

import type { CSSProperties, ReactNode } from "react";
import {
  CREATE_FLOW_ERROR_HEIGHT,
  CREATE_FLOW_NOTICES_HEIGHT,
  CREATE_FLOW_NOTICES_ID,
} from "./createFlowLayoutTokens";

/** Top padding below the create-flow top nav, at every width (the name is legacy). */
export type CreateFlowContentTopBelowMd = "none" | "space-1400" | "space-800";

const contentTopBelowMdClass: Record<CreateFlowContentTopBelowMd, string> = {
  none: "",
  "space-1400": "pt-[var(--space-1400)]",
  "space-800": "pt-[var(--space-800)]",
};

/**
 * Two spaces that share what is left, so a step that fits is centered, with
 * the space above its title's words (`--title-space`) as part of it. The upper
 * one never gets smaller than what puts the title 115 from the top of the
 * screen (93 under 640), so a longer step starts there and scrolls. An error
 * takes its height from the space under the step only.
 */
const CENTERED_CLASS =
  "min-h-[calc(100%+var(--create-flow-notices-height,0px))] before:min-h-[39px] before:flex-[1_0_calc(var(--title-space,0px)+var(--create-flow-error-height,0px)/2)] md:before:min-h-[43px] after:-mb-[calc(var(--create-flow-error-height,0px)/2)] after:min-h-[calc(var(--space-600)+var(--create-flow-error-height,0px)/2)] after:flex-[1_0_0px]";

/**
 * The design's title box has room above its words, and the box is what it
 * centers. A step too long to center has no use for it.
 */
export type CreateFlowTitleSpace = "none" | "deck" | "values";

const titleSpaceClass: Record<CreateFlowTitleSpace, string> = {
  none: "",
  deck: "[--title-space:var(--space-200)] md:[--title-space:var(--space-300)]",
  values: "[--title-space:var(--space-100)]",
};

/**
 * A message above the footer makes the step shorter. The step keeps its height
 * and scrolls instead, or the title would jump each time a message comes or
 * goes.
 */
function keepHeightUnderNotices(step: HTMLElement | null) {
  const notices = document.getElementById(CREATE_FLOW_NOTICES_ID);
  if (!step || !notices) return undefined;
  const measure = () =>
    step.style.setProperty(
      CREATE_FLOW_NOTICES_HEIGHT,
      `${notices.offsetHeight}px`,
    );
  measure();
  if (typeof ResizeObserver === "undefined") return undefined;
  const observer = new ResizeObserver(measure);
  observer.observe(notices);
  return () => observer.disconnect();
}

interface CreateFlowStepShellProps {
  children: ReactNode;
  /**
   * Centers the step between the top bar and the footer. The content then sets
   * no space of its own above its title or under its last line, because that
   * would count as content.
   */
  centered?: boolean;
  /** With `centered`: the space above the title that counts as content. */
  titleSpace?: CreateFlowTitleSpace;
  /**
   * With `centered`: what comes and goes under the content, such as matches or
   * an error. It takes no part in the centering, so the title stays in place.
   */
  below?: ReactNode;
  /**
   * With `centered`: the height, as a CSS length, of the errors that stand
   * between the answers now. The title then stays where it was without them.
   */
  errorHeight?: string;
  contentTopBelowMd?: CreateFlowContentTopBelowMd;
  className?: string;
}

/**
 * Page margins and content width for create-flow steps, from the shared page
 * grid (`page-container` in `app/tailwind.css`). `centered` is the one place
 * for where a step sits.
 */
export function CreateFlowStepShell({
  children,
  centered = false,
  titleSpace = "none",
  below,
  errorHeight,
  contentTopBelowMd = "none",
  className = "",
}: CreateFlowStepShellProps) {
  const top = centered
    ? `${CENTERED_CLASS} ${titleSpaceClass[titleSpace]}`
    : contentTopBelowMdClass[contentTopBelowMd];
  return (
    <div
      ref={centered ? keepHeightUnderNotices : undefined}
      style={
        centered && errorHeight
          ? ({ [CREATE_FLOW_ERROR_HEIGHT]: errorHeight } as CSSProperties)
          : undefined
      }
      className={`page-container flex min-w-0 shrink-0 flex-col items-center ${top} ${className}`.trim()}
    >
      {children}
      {centered && below ? (
        // `relative` keeps it above the space it lies over, which would take its presses.
        <div className="relative h-0 w-full shrink-0">
          <div className="pb-[var(--space-600)]">{below}</div>
        </div>
      ) : null}
    </div>
  );
}
