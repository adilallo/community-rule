"use client";

/**
 * Figma: ".utility / Step Card" (23742:49583) and ".utility / Add Section Row"
 * (27699:772344). One section of a card, or the row that adds one.
 */

import { memo, useId, useLayoutEffect, useState } from "react";
import Icon from "../../../components/asset/icon";
import { useAfterMotion } from "../../../hooks/useAfterMotion";
import { WholeWords } from "./WholeWords";

export type CardPartRowProps = {
  /** Focus returns to the row by this id when its section closes. */
  id: string;
  title: string;
  /** One line under the title: how the section starts, or its question. */
  line: string;
  onClick: () => void;
} & (
  | {
      kind?: "part";
      finished: boolean;
      /** Finished since the list last showed, so its tick fades in. */
      hasNewTick?: boolean;
      stateText: string;
    }
  | { kind: "add" }
);

function FinishedMark({
  finished,
  hasNewTick,
}: {
  finished: boolean;
  hasNewTick: boolean;
}) {
  const [waits, setWaits] = useState(hasNewTick);
  const afterMotion = useAfterMotion();
  const isTicked = finished && !waits;

  useLayoutEffect(() => {
    if (waits) return afterMotion("wait", () => setWaits(false));
  }, [afterMotion, waits]);

  return (
    <span
      aria-hidden
      className="flex size-4 shrink-0 items-center justify-center"
    >
      <svg
        width="14"
        height="14"
        viewBox="0 0 14 14"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        data-mark={isTicked ? "finished" : "open"}
      >
        <circle
          cx="7"
          cy="7"
          r="6"
          strokeWidth={1.5}
          className={`motion-change stroke-[var(--color-content-default-tertiary)] ${isTicked ? "opacity-0" : ""}`}
        />
        <path
          d="M12 3.5L5.5 10.5L2 7"
          strokeWidth={2}
          className={`motion-change stroke-[var(--color-content-default-secondary)] ${isTicked ? "" : "opacity-0"}`}
        />
      </svg>
    </span>
  );
}

function CardPartRowComponent(props: CardPartRowProps) {
  const { id, title, line, onClick } = props;
  const lineId = useId();
  const stateId = useId();
  const isAdd = props.kind === "add";

  return (
    <button
      type="button"
      id={id}
      onClick={onClick}
      aria-label={title}
      aria-describedby={isAdd ? lineId : `${stateId} ${lineId}`}
      className={`flex w-full shrink-0 cursor-pointer items-center gap-[var(--space-300)] rounded-[var(--radius-300)] p-[var(--space-300)] text-left outline-1 -outline-offset-1 outline-solid card-edge card-fill [--card-edge:var(--color-border-default-brand-primary)] focus-visible:shadow-[var(--shadow-focus-default)] ${
        isAdd
          ? "outline-[var(--color-border-default-control)] [--card-fill:var(--color-surface-default-secondary)]"
          : "outline-[var(--color-border-default-secondary)] bg-[var(--color-surface-default-secondary)] [--card-fill:var(--color-surface-default-tertiary)]"
      }`}
    >
      {isAdd ? (
        <span className="flex size-4 shrink-0 items-center justify-center text-[color:var(--color-content-default-brand-primary)]">
          <Icon name="add" size={20} className="shrink-0" />
        </span>
      ) : (
        <>
          <span id={stateId} className="sr-only">
            {props.stateText}
          </span>
          <FinishedMark
            finished={props.finished}
            hasNewTick={props.hasNewTick ?? false}
          />
        </>
      )}
      <span className="flex min-w-0 flex-1 flex-col items-start gap-[var(--space-100)]">
        <span
          className={`w-full text-[color:var(--color-content-default-primary)] [overflow-wrap:anywhere] ${
            isAdd ? "text-medium-label" : "text-medium-paragraph font-medium"
          }`}
        >
          <WholeWords text={title} />
        </span>
        <span
          id={lineId}
          className="min-h-[20px] w-full truncate text-small-paragraph text-[color:var(--color-content-default-tertiary)]"
        >
          {line}
        </span>
      </span>
      {isAdd ? null : (
        <span className="flex size-4 shrink-0 items-center justify-center text-[color:var(--color-content-default-tertiary)]">
          <Icon name="chevron_right" size={16} />
        </span>
      )}
    </button>
  );
}

CardPartRowComponent.displayName = "CardPartRow";

export const CardPartRow = memo(CardPartRowComponent);
