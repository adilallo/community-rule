"use client";

import type { ReactNode } from "react";
import { CreateFlowHeaderLockup } from "./CreateFlowHeaderLockup";
import { CreateFlowStepShell } from "./CreateFlowStepShell";

/** The review card fills its column; `Rule` sets its own padding and radius. */
export const CREATE_FLOW_REVIEW_RULE_LAYOUT_CLASS = "w-full min-w-0";

type CreateFlowLockupCardStepShellProps = {
  lockupTitle: string;
  lockupDescription?: string;
  children: ReactNode;
};

/** Lockup + card: two halves from `lg`, centered when it fits. */
export function CreateFlowLockupCardStepShell({
  lockupTitle,
  lockupDescription,
  children,
}: CreateFlowLockupCardStepShellProps) {
  return (
    <CreateFlowStepShell
      contentTopBelowMd="space-800"
      className="pb-[var(--space-2400)] md:pt-[var(--space-600)] lg:my-auto lg:py-[var(--space-600)]"
    >
      <div className="flex w-full min-w-0 flex-col gap-4 md:gap-[var(--space-800)] lg:grid lg:grid-cols-2 lg:gap-[var(--space-600)]">
        <div className="title-column flex min-w-0 flex-col lg:justify-center">
          <CreateFlowHeaderLockup
            title={lockupTitle}
            description={lockupDescription}
            justification="left"
          />
        </div>
        <div className="flex min-w-0 flex-col items-stretch gap-4 md:gap-6">
          {children}
        </div>
      </div>
    </CreateFlowStepShell>
  );
}
