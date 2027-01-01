"use client";

import type { ReactNode } from "react";
import { CreateFlowHeaderLockup } from "./CreateFlowHeaderLockup";
import { CreateFlowStepShell } from "./CreateFlowStepShell";

/** The review card fills its column; `Rule` sets its own padding and radius. */
export const CREATE_FLOW_REVIEW_RULE_LAYOUT_CLASS = "w-full min-w-0";

/**
 * Keeps a heading above the card still while the card scrolls, on a background
 * so the card passes behind. Phones and short windows scroll it away, or it
 * would take the room the card needs. The heading scrolls up until 43 is left
 * above it, and stays there.
 */
const PINNED_ABOVE_CLASS =
  "tall:md:max-lg:sticky tall:md:max-lg:top-0 tall:md:max-lg:z-[1] tall:md:max-lg:-mt-[43px] tall:md:max-lg:-mb-[var(--space-400)] tall:md:max-lg:bg-[var(--color-surface-default-primary)] tall:md:max-lg:pt-[43px] tall:md:max-lg:pb-[var(--space-400)]";

/**
 * Side by side, the card centers on the middle of the window and the title
 * starts 111 under the top bar, the padding of the step included. The top bar is
 * 72 tall and the footer 70, or 62 with no progress bar, so the paddings differ
 * to make up for it. A change to either bar's height moves these numbers.
 * A card too tall for the window starts right under the top bar: its column
 * takes the shell's top padding back, on both sides so its middle stays.
 */
const SIDE_BY_SIDE_CLASS = {
  progressBar: {
    shell: "tall:lg:pb-[var(--space-600)] tall:lg:pt-[22px]",
    lockup: "tall:lg:top-[22px] tall:lg:pt-[89px]",
    card: "tall:lg:-my-[22px]",
    noticesTop: "tall:lg:not-empty:pt-[22px]",
    belowCard: "tall:lg:min-h-[22px]",
  },
  noProgressBar: {
    shell: "tall:lg:pb-[var(--space-300)] tall:lg:pt-[2px]",
    lockup: "tall:lg:top-[2px] tall:lg:pt-[109px]",
    card: "tall:lg:-my-[2px]",
    noticesTop: "tall:lg:not-empty:pt-[2px]",
    belowCard: "tall:lg:min-h-[2px]",
  },
};

/** A focused chip must not stop behind the pinned heading. */
const CARD_FOCUS_ROOM_CLASS =
  "tall:md:max-lg:[&_:is(a,button)]:scroll-mt-[179px]";
/** The same with a link in the heading, which makes it 40 taller. */
const CARD_FOCUS_ROOM_WITH_LINK_CLASS =
  "tall:md:max-lg:[&_:is(a,button)]:scroll-mt-[219px]";

type CreateFlowLockupCardStepShellProps = {
  lockupTitle?: string;
  lockupDescription?: string;
  /** Shown in place of the title and description, for a loading page. */
  lockup?: ReactNode;
  /** One line under the title and description. */
  lockupLink?: ReactNode;
  /**
   * Pins the heading where it sits above the card. Only for a short one: a tall
   * one would leave the card no room.
   */
  pinLockup?: boolean;
  /** Whether the step's footer has a progress bar. */
  hasProgressBar?: boolean;
  /** The page takes the place of its loading shapes. */
  fadeIn?: boolean;
  /** Alerts shown above the card. */
  notices?: ReactNode;
  children: ReactNode;
};

/** Lockup + card, side by side from `lg`, where only the card scrolls. */
export function CreateFlowLockupCardStepShell({
  lockupTitle = "",
  lockupDescription,
  lockup,
  lockupLink,
  pinLockup = false,
  hasProgressBar = false,
  fadeIn = false,
  notices,
  children,
}: CreateFlowLockupCardStepShellProps) {
  const sideBySide =
    SIDE_BY_SIDE_CLASS[hasProgressBar ? "progressBar" : "noProgressBar"];
  const cardFocusRoom = !pinLockup
    ? ""
    : lockupLink
      ? CARD_FOCUS_ROOM_WITH_LINK_CLASS
      : CARD_FOCUS_ROOM_CLASS;

  return (
    <CreateFlowStepShell hasOwnTopFromLg className={sideBySide.shell}>
      <div
        className={`flex w-full min-w-0 flex-col gap-4 md:gap-[var(--space-800)] lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(564px,1fr)] lg:gap-[var(--space-600)] ${fadeIn ? "motion-fade" : ""}`}
      >
        <div
          className={`title-column flex min-w-0 flex-col lg:pt-[111px] tall:lg:sticky tall:lg:self-start ${sideBySide.lockup} ${pinLockup ? PINNED_ABOVE_CLASS : ""}`}
        >
          {lockup ?? (
            <CreateFlowHeaderLockup
              title={lockupTitle}
              description={lockupDescription}
              justification="left"
              className="pt-0"
            />
          )}
          {lockupLink ? (
            <div className="flex pt-[var(--space-100)] pb-[var(--space-300)]">
              {lockupLink}
            </div>
          ) : null}
        </div>
        <div
          className={`flex min-w-0 flex-col items-stretch lg:pt-[43px] tall:lg:min-h-[calc(100dvh-144px)] tall:lg:pt-0 ${sideBySide.card} ${cardFocusRoom}`}
        >
          {/* Equal room above and below centers the card; notices fill the room above first. */}
          <div className="flex min-w-0 flex-col justify-end tall:lg:flex-[1_0_0px]">
            <div
              className={`flex flex-col gap-4 not-empty:pb-4 md:gap-6 md:not-empty:pb-6 ${sideBySide.noticesTop}`}
            >
              {notices}
            </div>
          </div>
          <div className="min-w-0">{children}</div>
          <div className={`tall:lg:flex-[1_0_0px] ${sideBySide.belowCard}`} />
        </div>
      </div>
    </CreateFlowStepShell>
  );
}
