"use client";

import Icon from "../../asset/icon";
import Tag from "../../utility/Tag";
import type { SelectionViewProps } from "./Selection.types";

/**
 * CSS cannot set the gap of a dashed border, so the picked card's edge
 * (3 on, 12 off) is a stroked rectangle.
 */
function SelectedEdge() {
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 size-full"
    >
      <rect
        x="1.5"
        y="1.5"
        rx="6.5"
        fill="none"
        strokeDasharray="3 12"
        className="h-[calc(100%-3px)] w-[calc(100%-3px)] stroke-[color:var(--color-border-default-primary)] stroke-3 group-hover:stroke-[color:var(--color-border-default-brand-primary)] group-hover:stroke-[1.5px] forced-colors:stroke-[Highlight]"
      />
    </svg>
  );
}

export function SelectionView({
  label,
  supportText,
  hasRecommendedTag,
  selected,
  disabled,
  orientation,
  hasHelpIcon,
  statusLine,
  statusLineId,
  id,
  className,
  onClick,
  onKeyDown,
}: SelectionViewProps) {
  const isRow = orientation === "horizontal";

  return (
    <div
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-pressed={selected}
      aria-disabled={disabled || undefined}
      aria-label={supportText ? `${label}: ${supportText}` : label}
      aria-describedby={statusLine ? statusLineId : undefined}
      onClick={onClick}
      onKeyDown={onKeyDown}
      data-card-id={id}
      data-figma-node="16775:28761"
      className={`group relative flex w-full min-w-0 flex-col gap-[var(--space-150)] rounded-[var(--radius-200)] bg-[var(--color-surface-invert-primary)] p-[var(--space-400)] text-left outline-[1.5px] -outline-offset-[1.5px] outline-transparent outline-solid focus-visible:shadow-[var(--shadow-focus-default)] ${
        disabled ? "cursor-not-allowed" : "cursor-pointer"
      } ${
        selected || disabled
          ? ""
          : "hover:outline-[var(--color-border-default-brand-primary)]"
      } ${className}`}
    >
      <div className="flex w-full min-w-0 items-start gap-[var(--space-300)]">
        <span
          className={`flex min-w-0 flex-1 items-center gap-[var(--space-100)] text-[color:var(--color-content-invert-secondary)] ${
            isRow
              ? "text-medium-paragraph font-medium"
              : "text-small-paragraph font-medium"
          }`}
        >
          <span className="min-w-0 break-words">{label}</span>
          {isRow && hasHelpIcon ? <Icon name="help" size={16} /> : null}
        </span>
        {selected ? (
          <Tag variant="selected" />
        ) : hasRecommendedTag ? (
          <Tag variant="recommended" />
        ) : null}
      </div>
      {supportText ? (
        <span className="break-words text-small-paragraph text-[color:var(--color-content-invert-tertiary)]">
          {supportText}
        </span>
      ) : null}
      {statusLine ? (
        <span
          id={statusLineId}
          className="text-x-small-paragraph text-[color:var(--color-content-invert-tertiary)]"
        >
          {statusLine}
        </span>
      ) : null}
      {selected ? <SelectedEdge /> : null}
    </div>
  );
}
