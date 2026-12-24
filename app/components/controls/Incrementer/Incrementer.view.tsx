"use client";

import { memo } from "react";
import Icon from "../../asset/icon";
import Button from "../../buttons/Button";
import type { IncrementerViewProps } from "./Incrementer.types";

function IncrementerView({
  displayValue,
  disabled,
  atMin,
  atMax,
  onDecrement,
  onIncrement,
  decrementAriaLabel,
  incrementAriaLabel,
  className,
}: IncrementerViewProps) {
  const valueColor = disabled
    ? "text-[color:var(--color-content-default-tertiary,#b4b4b4)]"
    : "text-[color:var(--color-content-default-primary,#fff)]";

  return (
    <div
      className={`inline-flex items-center gap-[var(--space-400)] ${className}`.trim()}
      data-figma-node="17857:30943"
    >
      <Button
        palette="inverse"
        hasText={false}
        leadingIcon={<Icon name="remove" />}
        onClick={onDecrement}
        disabled={disabled || atMin}
        ariaLabel={decrementAriaLabel}
        className="px-[var(--space-200)]"
      />
      <span
        aria-live="polite"
        className={`shrink-0 whitespace-nowrap text-small-label ${valueColor}`}
      >
        {displayValue}
      </span>
      <Button
        palette="inverse"
        hasText={false}
        leadingIcon={<Icon name="add" />}
        onClick={onIncrement}
        disabled={disabled || atMax}
        ariaLabel={incrementAriaLabel}
        className="px-[var(--space-200)]"
      />
    </div>
  );
}

IncrementerView.displayName = "IncrementerView";

export default memo(IncrementerView);
