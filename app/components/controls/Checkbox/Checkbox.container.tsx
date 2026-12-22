"use client";

import { memo } from "react";
import { useComponentId } from "../../../hooks";
import { CheckboxView } from "./Checkbox.view";
import type { CheckboxProps } from "./Checkbox.types";

/**
 * Figma: "Control / Checkbox Group" (5944:59609). Single boolean checkbox with
 * optional label. The native input is the only checkbox in the accessibility
 * tree; a click on the words toggles it once.
 */
const CheckboxContainer = memo<CheckboxProps>(
  ({
    checked = false,
    mode: modeProp = "standard",
    state: _stateProp = "default",
    disabled = false,
    label,
    subtext,
    className = "",
    onChange,
    id,
    name,
    value,
    ariaLabel,
  }) => {
    const isInverse = modeProp === "inverse";
    const isStandard = modeProp === "standard";

    const { id: checkboxId, labelId } = useComponentId("checkbox", id);
    const subtextId = `${checkboxId}-subtext`;

    const baseBox = `
      flex
      items-center
      justify-center
      shrink-0
      w-[24px]
      h-[24px]
      rounded-[4px]
    `
      .trim()
      .replace(/\s+/g, " ");

    const combinedBoxStyles = isStandard
      ? `${baseBox} bg-[var(--color-surface-default-primary)] border border-solid border-[var(--color-border-default-control)]`
      : isInverse
        ? `${baseBox} bg-transparent border border-solid border-[var(--color-border-invert-primary)]`
        : baseBox;

    const checkColor = isStandard
      ? "var(--color-content-default-brand-primary)"
      : "var(--color-content-invert-primary)";

    const labelColor = isInverse
      ? "var(--color-content-invert-primary)"
      : "var(--color-content-default-primary)";

    const subtextColor = isInverse
      ? "var(--color-content-invert-secondary)"
      : "var(--color-content-default-tertiary)";

    const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
      if (disabled) return;
      onChange?.({
        checked: event.target.checked,
        value,
        event,
      });
    };

    return (
      <CheckboxView
        checkboxId={checkboxId}
        labelId={labelId}
        checked={checked}
        disabled={disabled}
        label={label}
        subtext={subtext}
        subtextId={subtextId}
        name={name}
        value={value}
        className={className}
        combinedBoxStyles={combinedBoxStyles}
        labelColor={labelColor}
        subtextColor={subtextColor}
        checkColor={checkColor}
        ariaLabel={ariaLabel}
        onChange={handleChange}
      />
    );
  },
);

CheckboxContainer.displayName = "Checkbox";

export default CheckboxContainer;
