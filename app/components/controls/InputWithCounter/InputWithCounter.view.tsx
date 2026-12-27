"use client";

import { onEnterKey } from "../../../../lib/onEnterKey";
import TextInput from "../TextInput";
import type { InputWithCounterProps } from "./InputWithCounter.types";

export function InputWithCounterView({
  label,
  hasFormHeader = true,
  placeholder,
  value,
  onChange,
  maxLength,
  hasHelpIcon = false,
  className = "",
  inputClassName = "",
  onEnter,
}: InputWithCounterProps) {
  return (
    <div className={className}>
      <TextInput
        label={label}
        hasFormHeader={hasFormHeader}
        placeholder={placeholder}
        value={value}
        onChange={(e) => {
          if (e.target.value.length <= maxLength) {
            onChange(e.target.value);
          }
        }}
        maxLength={maxLength}
        onKeyDown={onEnter ? onEnterKey(onEnter) : undefined}
        hasHelpIcon={hasHelpIcon}
        textHint={`${value.length}/${maxLength}`}
        className={inputClassName}
      />
    </div>
  );
}
