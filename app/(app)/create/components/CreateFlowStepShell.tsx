"use client";

import type { ReactNode } from "react";
import { CREATE_FLOW_NOTICES_ID } from "./createFlowLayoutTokens";

/**
 * Where the title starts. `standard` is 93 from the top of the screen under
 * 640, 208 from 640 and 183 from 1024. `high` is for a library that shows every
 * card: 93, then 115. `highFromLg` is `standard` until 1024 and 115 from there.
 * `centered` is for a question: the step stands in the middle between the top
 * bar and the footer. One that has less than 20 to spare above and below is too
 * long for that and starts at `standard`.
 */
export type CreateFlowTitleStart =
  | "standard"
  | "high"
  | "highFromLg"
  | "centered";

/**
 * The numbers are less the top bar, which is 54 tall under 640 and 72 from
 * there. A change to its height moves every title.
 */
const TITLE_START_CLASS: Record<CreateFlowTitleStart, string> = {
  standard: "pt-[39px] md:pt-[136px] pb-[var(--space-600)]",
  high: "pt-[39px] md:pt-[43px] pb-[var(--space-600)]",
  highFromLg: "pt-[39px] md:pt-[136px] pb-[var(--space-600)]",
  // A question with less than `least-space` above and below is too long to
  // center. `bars` is the top bar and the footer. A window too short to pin the
  // footer grows with the step, so there `main` is not the room between them.
  centered:
    "[--least-space:var(--space-500)] [--standard-start:39px] md:[--standard-start:136px] lg:[--standard-start:111px] [--bars:calc(124px+env(safe-area-inset-bottom,0px))] md:[--bars:calc(142px+env(safe-area-inset-bottom,0px))] h-[calc(100dvh-var(--bars))] tall:h-[calc(100%+var(--create-flow-notices-height,0px))] flex-wrap before:mt-auto before:mb-[calc(var(--least-space)-var(--standard-start))] before:shrink-0 data-held:h-auto data-held:flex-nowrap data-held:before:hidden",
};
const TITLE_START_FROM_LG_CLASS: Record<CreateFlowTitleStart, string> = {
  standard: "lg:pt-[111px]",
  high: "lg:pt-[43px]",
  highFromLg: "lg:pt-[43px]",
  centered: "",
};

/**
 * With the spacer above it, this comes to the step and the least space on both
 * sides. While that fits, the two auto margins put it in the middle. When it
 * does not, it wraps, which leaves the spacer behind and its own `standard`
 * space on top. So the first paint is right before any script has run.
 */
const CENTERED_CONTENT_CLASS =
  "mb-auto flex w-full shrink-0 flex-col items-center pt-[var(--create-flow-title-space,var(--standard-start))] pb-[var(--least-space)]";

/**
 * Keeps the space above a centered step as it was when the step opened. An
 * error, an added answer or a late font makes the step taller. The title would
 * move up with each, and jump once the step no longer fits. A message above the
 * footer takes height from the step too, so its height is added back while the
 * place is found.
 */
function holdTitleSpace(step: HTMLElement | null) {
  const content = step?.firstElementChild?.firstElementChild;
  if (!step || !content) return undefined;
  const hold = () => {
    const notices = document.getElementById(CREATE_FLOW_NOTICES_ID);
    step.removeAttribute("data-held");
    step.style.removeProperty("--create-flow-title-space");
    step.style.setProperty(
      "--create-flow-notices-height",
      `${notices?.offsetHeight ?? 0}px`,
    );
    const space =
      content.getBoundingClientRect().top - step.getBoundingClientRect().top;
    step.style.removeProperty("--create-flow-notices-height");
    step.style.setProperty("--create-flow-title-space", `${space}px`);
    step.setAttribute("data-held", "");
  };
  hold();
  window.addEventListener("resize", hold);
  return () => window.removeEventListener("resize", hold);
}

interface CreateFlowStepShellProps {
  children: ReactNode;
  titleStart?: CreateFlowTitleStart;
  /**
   * For a step whose halves stand side by side from `lg`. Each then sets the
   * space above it, because only the title starts at the set height.
   */
  hasOwnTopFromLg?: boolean;
  className?: string;
}

/**
 * Page margins and content width for create-flow steps, from the shared page
 * grid (`page-container` in `app/tailwind.css`), and the one place for the
 * height a step's title starts at. Nothing a person does on a step moves its
 * title. A step too long for the window scrolls. In a centered step, space
 * above the title or under the last line would count as content.
 */
export function CreateFlowStepShell({
  children,
  titleStart = "standard",
  hasOwnTopFromLg = false,
  className = "",
}: CreateFlowStepShellProps) {
  return (
    <div
      ref={titleStart === "centered" ? holdTitleSpace : undefined}
      className={`page-container flex min-w-0 shrink-0 flex-col items-center ${
        TITLE_START_CLASS[titleStart]
      } ${
        hasOwnTopFromLg ? "lg:pt-0" : TITLE_START_FROM_LG_CLASS[titleStart]
      } ${className}`.trimEnd()}
    >
      {titleStart === "centered" ? (
        <div className={CENTERED_CONTENT_CLASS}>{children}</div>
      ) : (
        children
      )}
    </div>
  );
}
