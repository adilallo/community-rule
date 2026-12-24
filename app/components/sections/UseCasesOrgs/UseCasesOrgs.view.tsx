"use client";

import { memo } from "react";
import type { UseCasesOrgsViewProps } from "./UseCasesOrgs.types";

function UseCasesOrgsView({ children, className = "" }: UseCasesOrgsViewProps) {
  return (
    <section
      data-figma-node="21993-33687"
      className={`bg-[var(--color-surface-default-primary)] page-container pb-[var(--space-1200)] ${className}`.trim()}
    >
      <div className="flex w-full flex-wrap items-center justify-center gap-[var(--space-600)] lg:flex-nowrap [&>*]:min-w-0">
        {children}
      </div>
    </section>
  );
}

UseCasesOrgsView.displayName = "UseCasesOrgsView";

export default memo(UseCasesOrgsView);
