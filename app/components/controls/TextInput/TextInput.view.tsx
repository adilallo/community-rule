import { forwardRef } from "react";
import { getAssetPath, ASSETS } from "../../../../lib/assetUtils";
import type { TextInputViewProps } from "./TextInput.types";

export const TextInputView = forwardRef<HTMLInputElement, TextInputViewProps>(
  (
    {
      inputId,
      labelId,
      label,
      placeholder,
      value,
      name,
      type,
      disabled,
      readOnly = false,
      error = false,
      className: _className,
      containerClasses,
      labelClasses,
      inputClasses,
      borderRadius,
      handleChange,
      handleFocus,
      handleBlur,
      handleMouseDown,
      showHelpIcon = true,
      inputWrapperClasses = "relative",
      focusRingClasses = "",
      textHint = false,
      hasFormHeader = true,
      maxLength,
      helpIconAlt,
      hintDefault,
      autoComplete,
      inputMode,
      required = false,
      form,
      autoFocus,
      onKeyDown,
      hintId,
      describedBy,
      state: _state,
      isFilled: _isFilled,
    },
    ref,
  ) => {
    const labelEl = label ? (
      hasFormHeader ? (
        <div className="flex flex-wrap gap-[var(--space-100)_var(--space-200)] items-baseline pr-[var(--space-100)] relative shrink-0 w-full">
          <div className="flex gap-[var(--space-050)] items-center relative shrink-0">
            <label
              id={labelId}
              htmlFor={inputId}
              className={`${labelClasses} font-medium text-[var(--color-content-default-primary)]`}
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
        <label id={labelId} htmlFor={inputId} className="sr-only">
          {label}
        </label>
      )
    ) : null;

    return (
      <div className={containerClasses}>
        {labelEl}
        <div className={inputWrapperClasses}>
          <div className={disabled ? "opacity-40" : ""}>
            <input
              ref={ref}
              id={inputId}
              name={name}
              type={type}
              value={value}
              placeholder={placeholder}
              onChange={handleChange}
              onFocus={handleFocus}
              onBlur={handleBlur}
              onKeyDown={onKeyDown}
              onMouseDown={handleMouseDown}
              disabled={disabled}
              readOnly={readOnly}
              maxLength={maxLength}
              autoComplete={autoComplete}
              inputMode={inputMode}
              required={required}
              form={form}
              autoFocus={autoFocus}
              aria-invalid={error || undefined}
              aria-required={required || undefined}
              aria-describedby={describedBy}
              className={inputClasses}
              style={{ borderRadius }}
            />
          </div>
          {focusRingClasses && (
            <div className={focusRingClasses} aria-hidden="true" />
          )}
        </div>
        {textHint && (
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
        )}
      </div>
    );
  },
);

TextInputView.displayName = "TextInputView";
