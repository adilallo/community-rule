"use client";

import { memo } from "react";
import { useComponentId } from "../../../hooks";
import { CheckboxView } from "./Checkbox.view";
import type { CheckboxProps } from "./Checkbox.types";

/**
 * Figma: "Control / Checkbox Button" (4804:18266) with the label and subtext of
 * "Control / Checkbox Group" (5944:59609). The native input is the only
 * checkbox in the accessibility tree; a click on the words toggles it once.
 */
const CheckboxContainer = memo<CheckboxProps>(
  ({
    checked,
    defaultChecked,
    palette = "default",
    size = "s",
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
    const { id: checkboxId, labelId } = useComponentId("checkbox", id);

    const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
      onChange?.({ checked: event.target.checked, value, event });
    };

    return (
      <CheckboxView
        checkboxId={checkboxId}
        labelId={labelId}
        subtextId={`${checkboxId}-subtext`}
        checked={checked}
        defaultChecked={defaultChecked}
        palette={palette}
        size={size}
        disabled={disabled}
        label={label}
        subtext={subtext}
        name={name}
        value={value}
        className={className}
        ariaLabel={ariaLabel}
        onChange={handleChange}
      />
    );
  },
);

CheckboxContainer.displayName = "Checkbox";

export default CheckboxContainer;
