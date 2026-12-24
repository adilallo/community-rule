"use client";

import type { ReactNode } from "react";
import { CreateFlowHeaderLockup } from "./CreateFlowHeaderLockup";
import { CreateFlowStepShell } from "./CreateFlowStepShell";

/** The review card fills its column; `Rule` sets its own padding and radius. */
export const CREATE_FLOW_REVIEW_RULE_LAYOUT_CLASS = "w-full min-w-0";

/**
 * Keeps the heading still while the card scrolls: beside the card, halfway down
 * the scroll region; above it, at the region's top, on a background so the card
 * passes behind. Phones and short windows scroll it away, or it would take the
 * room the card needs.
 */
const PINNED_LOCKUP_CLASS =
  "tall:md:sticky tall:md:max-lg:top-0 tall:md:max-lg:z-[1] tall:md:max-lg:-mt-[var(--space-600)] tall:md:max-lg:-mb-[var(--space-400)] tall:md:max-lg:bg-[var(--color-surface-default-primary)] tall:md:max-lg:pt-[var(--space-600)] tall:md:max-lg:pb-[var(--space-400)] tall:lg:top-1/2 tall:lg:self-start tall:lg:-translate-y-1/2";

/** A focused chip must not stop behind the pinned heading. */
const CARD_FOCUS_ROOM_CLASS =
  "tall:md:max-lg:[&_:is(a,button)]:scroll-mt-[160px]";

type CreateFlowLockupCardStepShellProps = {
  lockupTitle: string;
  lockupDescription?: string;
  /** Only for a short heading: a tall one would leave the card no room. */
  pinLockup?: boolean;
  children: ReactNode;
};

/** Lockup + card: two halves from `lg`, centered when it fits. */
export function CreateFlowLockupCardStepShell({
  lockupTitle,
  lockupDescription,
  pinLockup = false,
  children,
}: CreateFlowLockupCardStepShellProps) {
  return (
    <CreateFlowStepShell
      contentTopBelowMd="space-800"
      className="pb-[var(--space-600)] md:pt-[var(--space-600)] lg:my-auto lg:py-[var(--space-600)]"
    >
      <div className="flex w-full min-w-0 flex-col gap-4 md:gap-[var(--space-800)] lg:grid lg:grid-cols-2 lg:gap-[var(--space-600)]">
        <div
          className={`flex min-w-0 flex-col lg:justify-center ${pinLockup ? PINNED_LOCKUP_CLASS : ""}`}
        >
          <CreateFlowHeaderLockup
            title={lockupTitle}
            description={lockupDescription}
            justification="left"
          />
        </div>
        <div
          className={`flex min-w-0 flex-col items-stretch gap-4 md:gap-6 ${pinLockup ? CARD_FOCUS_ROOM_CLASS : ""}`}
        >
          {children}
        </div>
      </div>
    </CreateFlowStepShell>
  );
}
