import type { ReactNode } from "react";

/**
 * Where the title starts. `standard` is 93 from the top of the screen under
 * 640, 208 from 640 and 183 from 1024. `high` is for a library that shows every
 * card: 93, then 115. `highFromLg` is `standard` until 1024 and 115 from there.
 */
export type CreateFlowTitleStart = "standard" | "high" | "highFromLg";

/**
 * The numbers are less the top bar, which is 54 tall under 640 and 72 from
 * there. A change to its height moves every title.
 */
const TITLE_START_CLASS: Record<CreateFlowTitleStart, string> = {
  standard: "pt-[39px] md:pt-[136px]",
  high: "pt-[39px] md:pt-[43px]",
  highFromLg: "pt-[39px] md:pt-[136px]",
};
const TITLE_START_FROM_LG_CLASS: Record<CreateFlowTitleStart, string> = {
  standard: "lg:pt-[111px]",
  high: "lg:pt-[43px]",
  highFromLg: "lg:pt-[43px]",
};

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
 * height a step's title starts at. The title never depends on what is under it,
 * so it stays put from step to step. A step too long for the window scrolls.
 */
export function CreateFlowStepShell({
  children,
  titleStart = "standard",
  hasOwnTopFromLg = false,
  className = "",
}: CreateFlowStepShellProps) {
  return (
    <div
      className={`page-container flex min-w-0 shrink-0 flex-col items-center pb-[var(--space-600)] ${
        TITLE_START_CLASS[titleStart]
      } ${
        hasOwnTopFromLg ? "lg:pt-0" : TITLE_START_FROM_LG_CLASS[titleStart]
      } ${className}`.trimEnd()}
    >
      {children}
    </div>
  );
}
