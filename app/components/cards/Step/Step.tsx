"use client";

/**
 * Figma: "Card / Step" (18483:18969).
 */

import { memo } from "react";
import type { StepSizeValue } from "../../../../lib/propNormalization";
import SectionNumber from "../../sections/SectionNumber";

interface StepProps {
  number: number;
  text: string;
  /** Fixed size. Left out, the card follows the section's breakpoints. */
  size?: StepSizeValue;
}

const LARGE_CARD =
  "min-h-[238px] flex-col items-end justify-between gap-[22px] p-[var(--space-800)]";

const CARD_CLASSES: Record<StepSizeValue | "responsive", string> = {
  small: "flex-col items-end gap-[var(--space-400)] p-[var(--space-500)]",
  medium: "flex-row items-center gap-[var(--space-800)] p-[var(--space-800)]",
  large: LARGE_CARD,
  xlarge: LARGE_CARD,
  responsive:
    "flex-col items-end gap-[var(--space-400)] p-[var(--space-500)] sm:flex-row sm:items-center sm:gap-[var(--space-800)] sm:p-[var(--space-800)] lg:min-h-[238px] lg:flex-col lg:items-end lg:justify-between lg:gap-[22px]",
};

const TEXT_CLASSES: Record<StepSizeValue | "responsive", string> = {
  small: "text-[24px] leading-[32px]",
  medium: "text-[24px] leading-[32px]",
  large: "text-[24px] leading-[32px]",
  xlarge: "text-[32px] leading-[36px]",
  responsive:
    "text-[24px] leading-[32px] sm:max-lg:flex-1 xl:text-[32px] xl:leading-[36px]",
};

const Step = memo<StepProps>(({ number, text, size }) => {
  const layout = size ?? "responsive";

  return (
    <div
      className={`flex h-full rounded-[var(--radius-300)] bg-[var(--color-surface-invert-primary)] outline outline-1 -outline-offset-1 outline-transparent ${CARD_CLASSES[layout]}`}
      data-figma-node="18483:18969"
    >
      <div className="shrink-0">
        <SectionNumber number={number} />
      </div>
      <p
        className={`w-full min-w-0 font-bricolage-grotesque font-medium text-[color:var(--color-content-invert-secondary)] ${TEXT_CLASSES[layout]}`}
      >
        {text}
      </p>
    </div>
  );
});

Step.displayName = "Step";

export default Step;
