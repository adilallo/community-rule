import { forwardRef } from "react";
import InputLabel from "../../type/InputLabel";
import type { TextInputViewProps } from "./TextInput.types";

export const TextInputView = forwardRef<HTMLInputElement, TextInputViewProps>(
  (
    {
      inputId,
      labelId,
      inputSize,
      error,
      label,
      hasHelpIcon,
      hasFormHeader,
      hint,
      hintId,
      isActive,
      className = "",
      ...inputProps
    },
    ref,
  ) => (
    <div
      className="flex w-full min-w-0 flex-col gap-[var(--space-200)]"
      data-figma-node="5944:59685"
    >
      {label && hasFormHeader ? (
        <InputLabel
          id={labelId}
          htmlFor={inputId}
          label={label}
          hasHelpIcon={hasHelpIcon}
          tone="primary"
        />
      ) : null}
      {label && !hasFormHeader ? (
        <label id={labelId} htmlFor={inputId} className="sr-only">
          {label}
        </label>
      ) : null}
      <input
        {...inputProps}
        ref={ref}
        id={inputId}
        data-active={isActive || undefined}
        aria-invalid={error || undefined}
        aria-required={inputProps.required || undefined}
        className={`field px-[var(--space-300)] ${
          inputSize === "small" ? "h-10" : "h-10 md:h-11"
        } ${className}`}
      />
      {hint ? (
        <p
          id={hintId}
          className={`px-[var(--field-text-inset,0px)] text-x-small-paragraph ${
            error
              ? "text-[color:var(--color-content-default-negative-primary)]"
              : "text-[color:var(--color-content-default-tertiary)]"
          }`}
        >
          {hint}
        </p>
      ) : null}
    </div>
  ),
);

TextInputView.displayName = "TextInputView";
