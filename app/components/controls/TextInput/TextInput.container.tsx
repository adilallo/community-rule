"use client";

import { memo, forwardRef } from "react";
import {
  useComponentId,
  useFormField,
  usePointerFocus,
} from "../../../hooks";
import { useTranslation } from "../../../contexts/MessagesContext";
import { TextInputView } from "./TextInput.view";
import type { TextInputProps } from "./TextInput.types";

/**
 * Figma: "Control / Text Input" (5944:59685). Single-line field with an
 * optional label, help icon and hint.
 */
const TextInputContainer = forwardRef<HTMLInputElement, TextInputProps>(
  (
    {
      inputSize = "medium",
      disabled = false,
      error = false,
      onChange,
      onFocus,
      onBlur,
      onMouseDown,
      id,
      type = "text",
      className = "",
      hasHelpIcon = true,
      textHint = false,
      hasFormHeader = true,
      "aria-describedby": ariaDescribedBy,
      ...props
    },
    ref,
  ) => {
    const t = useTranslation("controlsChrome");
    const { id: inputId, labelId } = useComponentId("text-input", id);
    const hintId = textHint ? `${inputId}-hint` : undefined;
    const pointerFocus = usePointerFocus();
    const { handleChange, handleFocus, handleBlur } =
      useFormField<HTMLInputElement>(disabled, { onChange, onFocus, onBlur });

    return (
      <TextInputView
        {...props}
        ref={ref}
        inputId={inputId}
        labelId={labelId}
        inputSize={inputSize}
        type={type}
        disabled={disabled}
        error={error}
        className={className}
        hasHelpIcon={hasHelpIcon}
        hasFormHeader={hasFormHeader}
        hint={textHint === true ? t("hintDefault") : textHint || undefined}
        hintId={hintId}
        isActive={pointerFocus.isPointerFocused}
        onChange={handleChange}
        onFocus={handleFocus}
        onBlur={(e) => {
          pointerFocus.onBlur();
          handleBlur(e);
        }}
        onMouseDown={(e) => {
          pointerFocus.onMouseDown();
          onMouseDown?.(e);
        }}
        aria-describedby={
          [hintId, ariaDescribedBy].filter(Boolean).join(" ") || undefined
        }
      />
    );
  },
);

TextInputContainer.displayName = "TextInput";

export default memo(TextInputContainer);
