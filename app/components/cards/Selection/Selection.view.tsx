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
  tagId,
  footer,
  id,
  className,
  onClick,
  onKeyDown,
}: SelectionViewProps) {
  const isRow = orientation === "horizontal";
  const isRecommended = hasRecommendedTag && !selected;
  const describedBy = [
    isRecommended ? tagId : "",
    statusLine ? statusLineId : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      data-figma-node="16775:28761"
      className={`group relative flex w-full min-w-0 flex-col gap-[var(--space-300)] rounded-[var(--radius-200)] bg-[var(--color-surface-invert-primary)] p-[var(--space-400)] text-left outline-[1.5px] -outline-offset-[1.5px] outline-transparent outline-solid ${
        selected || disabled
          ? ""
          : "hover:outline-[var(--color-border-default-brand-primary)]"
      } ${className}`}
    >
      {/* A button cannot hold the footer's links, so its press area is a layer
          over the whole card and the footer sits above it. */}
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-pressed={selected}
        aria-disabled={disabled || undefined}
        aria-label={supportText ? `${label}: ${supportText}` : label}
        aria-describedby={describedBy || undefined}
        onClick={onClick}
        onKeyDown={onKeyDown}
        data-card-id={id}
        className={`flex w-full min-w-0 flex-col gap-[var(--space-150)] outline-none after:absolute after:inset-0 after:rounded-[var(--radius-200)] after:content-[''] focus-visible:after:shadow-[var(--shadow-focus-default)] ${
          disabled ? "cursor-not-allowed" : "cursor-pointer"
        }`}
      >
        <div className="flex w-full min-w-0 items-start gap-[var(--space-300)]">
          <span className="flex min-w-0 flex-1 items-center gap-[var(--space-100)] text-medium-label text-[color:var(--color-content-invert-secondary)]">
            <span className="min-w-0 break-words">{label}</span>
            {isRow && hasHelpIcon ? <Icon name="help" size={16} /> : null}
          </span>
          {/* As wide as the Recommended tag with or without one, so a pick
              never wraps the title again. */}
          <span className="flex min-w-[90px] shrink-0 justify-end">
            {selected ? (
              <Tag variant="selected" />
            ) : isRecommended ? (
              <span id={tagId} className="flex">
                <Tag variant="recommended" />
              </span>
            ) : null}
          </span>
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
      </div>
      {footer ? <div className="relative z-10 min-w-0">{footer}</div> : null}
      {selected ? <SelectedEdge /> : null}
    </div>
  );
}
