"use client";

import { memo } from "react";
import Icon from "../../asset/icon";
import type { InputLabelViewProps } from "./InputLabel.types";

function InputLabelView({
  label,
  hasHelpIcon,
  hasAsterisk,
  helperText,
  size,
  palette,
  tone,
  htmlFor,
  id,
  className = "",
  helpIconAlt,
}: InputLabelViewProps) {
  const isSmall = size === "s";
  const isInverse = palette === "inverse";

  const labelSize = isSmall ? "text-small-paragraph" : "text-medium-paragraph";
  const labelColor = isInverse
    ? "text-[color:var(--color-content-invert-secondary)]"
    : tone === "primary"
      ? "text-[color:var(--color-content-default-primary)]"
      : "text-[color:var(--color-content-default-secondary)]";
  const Label = htmlFor ? "label" : "p";

  return (
    <div
      className={`relative flex w-full pl-[var(--field-text-inset,0px)] ${
        isSmall
          ? "flex-wrap items-baseline gap-[var(--space-100)_var(--space-200)] pr-[max(var(--space-100),var(--field-text-inset,0px))]"
          : "items-center gap-[var(--space-100)] pr-[var(--field-text-inset,0px)]"
      } ${className}`}
      data-figma-node="19832:12274"
    >
      <div
        className={`relative flex min-w-0 items-center ${
          isSmall ? "gap-[var(--space-050)]" : "gap-[var(--space-100)]"
        }`}
      >
        <div className="relative flex min-w-0 items-start gap-px">
          <Label
            id={id}
            htmlFor={htmlFor}
            className={`${labelSize} ${labelColor} relative min-w-0`}
          >
            {label}
          </Label>
          {hasAsterisk && (
            <span
              className={`${
                isSmall
                  ? "text-xx-small-label"
                  : "font-medium text-[length:var(--space-300)] leading-[var(--space-300)]"
              } relative shrink-0 text-[color:var(--color-content-default-negative-primary)]`}
            >
              *
            </span>
          )}
        </div>
        {hasHelpIcon && (
          <span
            role="img"
            aria-label={helpIconAlt}
            className={`relative shrink-0 ${
              isInverse
                ? "text-[color:var(--color-border-invert-brand-primary)]"
                : "text-[color:var(--color-content-default-brand-secondary)]"
            }`}
          >
            <Icon name="help" size={isSmall ? 12 : 16} className="block" />
          </span>
        )}
      </div>
      {helperText && (
        <p
          className={`relative min-w-fit flex-[1_0_0] text-right text-[color:var(--color-content-default-tertiary)] ${
            isSmall ? "text-xx-small-paragraph" : "text-x-small-paragraph"
          }`}
        >
          {helperText}
        </p>
      )}
    </div>
  );
}

InputLabelView.displayName = "InputLabelView";

export default memo(InputLabelView);
