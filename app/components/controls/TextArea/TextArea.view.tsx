import { forwardRef } from "react";
import { getAssetPath, ASSETS } from "../../../../lib/assetUtils";
import type { TextAreaViewProps } from "./TextArea.types";

export const TextAreaView = forwardRef<HTMLTextAreaElement, TextAreaViewProps>(
  (
    {
      textareaId,
      labelId,
      label,
      placeholder,
      value,
      name,
      disabled,
      className: _className,
      rows,
      containerClasses,
      labelClasses,
      textareaClasses,
      borderRadius,
      handleChange,
      handleFocus,
      handleBlur,
      textHint = false,
      hasFormHeader = true,
      showHelpIcon = false,
      appearance: _appearance,
      helpIconAlt,
      hintDefault,
      // Component-only props: do not pass to DOM
      size: _size,
      labelVariant: _labelVariant,
      state: _state,
      error = false,
      ...props
    },
    ref,
  ) => {
    const labelEl = label ? (
      hasFormHeader ? (
        <div className="flex flex-wrap gap-[var(--space-100)_var(--space-200)] items-baseline pr-[var(--space-100)] relative shrink-0 w-full">
          <div className="flex gap-[var(--space-050)] items-center relative shrink-0">
            <label
              id={labelId}
              htmlFor={textareaId}
              className={`${labelClasses} font-medium text-[var(--color-content-default-secondary)]`}
            >
              {label}
            </label>
            {showHelpIcon && (
              <div className="relative shrink-0 size-[12px]">
                {/* eslint-disable-next-line @next/next/no-img-element -- icon asset */}
                <img
                  src={getAssetPath(ASSETS.ICON_HELP)}
                  alt={helpIconAlt}
                  className="block max-w-none size-full"
                />
              </div>
            )}
          </div>
        </div>
      ) : (
        <label id={labelId} htmlFor={textareaId} className="sr-only">
          {label}
        </label>
      )
    ) : null;

    const hintId = textHint ? `${textareaId}-hint` : undefined;
    const describedBy = [props["aria-describedby"], hintId]
      .filter((part): part is string => Boolean(part && String(part).length > 0))
      .join(" ") || undefined;

    return (
      <div className={containerClasses}>
        {labelEl}
        <div className={disabled ? "opacity-40" : ""}>
          <textarea
            ref={ref}
            id={textareaId}
            name={name}
            value={value}
            placeholder={placeholder}
            onChange={handleChange}
            onFocus={handleFocus}
            onBlur={handleBlur}
            disabled={disabled}
            rows={rows}
            className={textareaClasses}
            style={{ borderRadius }}
            aria-disabled={disabled}
            aria-invalid={props["aria-invalid"]}
            {...props}
            aria-describedby={describedBy}
          />
        </div>
        {textHint ? (
          <div className="flex items-start relative shrink-0 w-full">
            <p
              id={hintId}
              className={`flex-[1_0_0] text-x-small-paragraph min-h-px min-w-px relative ${
                error
                  ? "text-[color:var(--color-content-default-negative-primary)]"
                  : "text-[color:var(--color-content-default-tertiary)]"
              }`}
            >
              {typeof textHint === "string" ? textHint : hintDefault}
            </p>
          </div>
        ) : null}
      </div>
    );
  },
);

TextAreaView.displayName = "TextAreaView";
