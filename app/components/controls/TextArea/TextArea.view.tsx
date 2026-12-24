import { forwardRef } from "react";
import InputLabel from "../../type/InputLabel";
import type { TextAreaViewProps } from "./TextArea.types";

export const TextAreaView = forwardRef<HTMLTextAreaElement, TextAreaViewProps>(
  (
    {
      textareaId,
      labelId,
      error,
      label,
      hasHelpIcon,
      hasFormHeader,
      hint,
      hintId,
      isActive,
      className = "",
      containerClassName,
      ...textareaProps
    },
    ref,
  ) => (
    <div
      className={`flex w-full min-w-0 flex-col gap-[var(--space-200)] ${containerClassName}`}
      data-figma-node="5944:60260"
    >
      {label && hasFormHeader ? (
        <InputLabel
          id={labelId}
          htmlFor={textareaId}
          label={label}
          hasHelpIcon={hasHelpIcon}
          tone="primary"
        />
      ) : null}
      {label && !hasFormHeader ? (
        <label id={labelId} htmlFor={textareaId} className="sr-only">
          {label}
        </label>
      ) : null}
      <textarea
        {...textareaProps}
        ref={ref}
        id={textareaId}
        rows={1}
        data-active={isActive || undefined}
        aria-invalid={error || textareaProps["aria-invalid"] || undefined}
        className={`field field-area scrollbar-design ${className}`}
      />
      {hint ? (
        <p
          id={hintId}
          className={`px-[var(--field-text-inset,0px)] text-x-small-paragraph ${
            error
              ? "text-[color:var(--color-content-default-negative-primary)]"
              : "text-[color:var(--field-hint,var(--color-content-default-tertiary))]"
          }`}
        >
          {hint}
        </p>
      ) : null}
    </div>
  ),
);

TextAreaView.displayName = "TextAreaView";
