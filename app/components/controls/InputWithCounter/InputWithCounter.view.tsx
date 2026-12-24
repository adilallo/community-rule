"use client";

import TextInput from "../TextInput";
import type { InputWithCounterProps } from "./InputWithCounter.types";

export function InputWithCounterView({
  label,
  placeholder,
  value,
  onChange,
  maxLength,
  hasHelpIcon = false,
  className = "",
  inputClassName = "",
}: InputWithCounterProps) {
  return (
    <div className={className}>
      <TextInput
        label={label}
        placeholder={placeholder}
        value={value}
        onChange={(e) => {
          if (e.target.value.length <= maxLength) {
            onChange(e.target.value);
          }
        }}
        maxLength={maxLength}
        hasHelpIcon={hasHelpIcon}
        textHint={`${value.length}/${maxLength}`}
        className={inputClassName}
      />
    </div>
  );
}
