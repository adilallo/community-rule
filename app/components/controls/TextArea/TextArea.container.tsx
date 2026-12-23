"use client";

import { memo, forwardRef, useImperativeHandle, useRef } from "react";
import {
  useAutoGrow,
  useComponentId,
  useFormField,
  usePointerFocus,
} from "../../../hooks";
import { useTranslation } from "../../../contexts/MessagesContext";
import { TextAreaView } from "./TextArea.view";
import type { TextAreaProps } from "./TextArea.types";

/**
 * Figma: "Control / Text Area" (5944:60260). Multi-line field that grows with
 * its text, with an optional label, help icon and hint.
 */
const TextAreaContainer = forwardRef<HTMLTextAreaElement, TextAreaProps>(
  (
    {
      disabled = false,
      error = false,
      value,
      onChange,
      onFocus,
      onBlur,
      onMouseDown,
      id,
      className = "",
      containerClassName = "",
      textHint = false,
      hasFormHeader = true,
      hasHelpIcon = false,
      "aria-describedby": ariaDescribedBy,
      ...props
    },
    ref,
  ) => {
    const t = useTranslation("controlsChrome");
    const { id: textareaId, labelId } = useComponentId("textarea", id);
    const hintId = textHint ? `${textareaId}-hint` : undefined;
    const innerRef = useRef<HTMLTextAreaElement>(null);
    useImperativeHandle(ref, () => innerRef.current as HTMLTextAreaElement);
    useAutoGrow(innerRef, value);
    const pointerFocus = usePointerFocus();
    const { handleChange, handleFocus, handleBlur } =
      useFormField<HTMLTextAreaElement>(disabled, {
        onChange,
        onFocus,
        onBlur,
      });

    return (
      <TextAreaView
        {...props}
        ref={innerRef}
        textareaId={textareaId}
        labelId={labelId}
        value={value}
        disabled={disabled}
        error={error}
        className={className}
        containerClassName={containerClassName}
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
          [ariaDescribedBy, hintId].filter(Boolean).join(" ") || undefined
        }
      />
    );
  },
);

TextAreaContainer.displayName = "TextArea";

export default memo(TextAreaContainer);
