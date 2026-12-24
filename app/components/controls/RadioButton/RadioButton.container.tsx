"use client";

import { memo } from "react";
import { useComponentId } from "../../../hooks";
import { RadioButtonView } from "./RadioButton.view";
import type { RadioButtonProps } from "./RadioButton.types";

/**
 * Figma: "Control / Radio Button" (5944:59666) with the label and subtext of
 * "Control / Radio Group" (5944:59648). A native input, so radios that share a
 * name move with the arrow keys.
 */
const RadioButtonContainer = memo<RadioButtonProps>(
  ({
    checked,
    defaultChecked,
    palette = "default",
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
    const { id: radioId, labelId } = useComponentId("radio", id);

    const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
      onChange?.({ checked: event.target.checked, value, event });
    };

    return (
      <RadioButtonView
        radioId={radioId}
        labelId={labelId}
        subtextId={`${radioId}-subtext`}
        checked={checked}
        defaultChecked={defaultChecked}
        palette={palette}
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

RadioButtonContainer.displayName = "RadioButton";

export default RadioButtonContainer;
