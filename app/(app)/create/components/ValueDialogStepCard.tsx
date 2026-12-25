"use client";

/**
 * Figma: ".utility / Step Card" (23742:49583). One row in Overlay / Modal / Card
 * with Has Steps on, open (circle) or done (tick).
 */

import { memo, useId } from "react";
import { useTranslation } from "../../../contexts/MessagesContext";

export type ValueDialogStepCardProps = {
  /** Focus comes back to this id from the step, so it must stay the same. */
  id?: string;
  /** Shown with `stepBadgeLabel`, before the title of a row not yet done. */
  stepNumber?: number;
  stepBadgeLabel?: string;
  title: string;
  description: string;
  done: boolean;
  onClick: () => void;
};

function ValueDialogStepCardComponent({
  id,
  stepNumber,
  stepBadgeLabel,
  title,
  description,
  done,
  onClick,
}: ValueDialogStepCardProps) {
  const t = useTranslation("create.draftField");
  const stateId = useId();
  const descriptionId = useId();

  return (
    <button
      id={id}
      type="button"
      onClick={onClick}
      aria-label={title}
      aria-describedby={`${stateId} ${descriptionId}`}
      data-figma-node={done ? "23740:49582" : "23740:49581"}
      className="flex w-full shrink-0 items-center gap-[12px] rounded-[12px] bg-[var(--color-surface-default-secondary,#141414)] p-[12px] text-left outline-1 -outline-offset-1 outline-[var(--color-border-default-secondary,#303030)] outline-solid hover:outline-[1.5px] hover:-outline-offset-[1.5px] hover:outline-[var(--color-border-default-brand-primary,#fdfaa8)] focus-visible:shadow-[var(--shadow-focus-default)]"
    >
      <svg
        aria-hidden
        width="16"
        height="16"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        className={`shrink-0 ${
          done
            ? "text-[color:var(--color-content-default-secondary,#c2c2c2)]"
            : "text-[color:var(--color-content-default-tertiary,#a4a4a4)]"
        }`}
      >
        {done ? (
          <path
            d="M2 8.5L6 12.5L14 4"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : (
          <circle cx="8" cy="8" r="6.25" strokeWidth="1.5" />
        )}
      </svg>
      {!done && stepBadgeLabel ? (
        <span
          aria-hidden
          className="flex w-[48px] shrink-0 items-center justify-center rounded-[12px] bg-[var(--color-surface-default-primary)] py-[4px] text-[length:var(--sizing-250)] font-medium leading-[12px] text-[color:var(--color-content-default-secondary,#c2c2c2)]"
        >
          {stepBadgeLabel.replace("{n}", String(stepNumber))}
        </span>
      ) : null}
      <span className="flex min-w-0 flex-1 flex-col items-start gap-[4px]">
        <span className="w-full text-medium-paragraph text-[color:var(--color-content-default-primary)]">
          {title}
        </span>
        <span
          id={descriptionId}
          className={`line-clamp-2 w-full ${
            done
              ? "text-medium-paragraph text-[color:var(--color-content-default-secondary,#c2c2c2)]"
              : "text-small-paragraph text-[color:var(--color-content-default-tertiary,#a4a4a4)]"
          }`}
        >
          {description}
        </span>
      </span>
      <svg
        aria-hidden
        width="16"
        height="16"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        className="shrink-0 text-[color:var(--color-content-default-tertiary,#a4a4a4)]"
      >
        <path
          d="M6 4L10 8L6 12"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span id={stateId} className="hidden">
        {t(done ? "partFinished" : "partNotWritten")}
      </span>
    </button>
  );
}

ValueDialogStepCardComponent.displayName = "ValueDialogStepCard";

export const ValueDialogStepCard = memo(ValueDialogStepCardComponent);
