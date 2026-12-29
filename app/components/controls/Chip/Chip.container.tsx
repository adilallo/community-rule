"use client";

import { memo, useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "../../../contexts/MessagesContext";
import ChipView from "./Chip.view";
import type { ChipProps } from "./Chip.types";

/**
 * Figma: "Control / Chip" (17857:24814). Pill that can be picked, or a small
 * text field that adds a new one.
 */
const ChipContainer = memo<ChipProps>(
  ({
    label,
    type = "default",
    selected = false,
    disabled = false,
    pressableWhenDisabled = false,
    palette = "default",
    size = "s",
    className = "",
    onClick,
    onCheck,
    onClose,
    hasWarning = false,
    ariaLabel,
    role,
    isToggle = true,
  }) => {
    const t = useTranslation("controlsChrome");
    const isCustom = type === "custom";

    const [inputValue, setInputValue] = useState("");
    const inputRef = useRef<HTMLInputElement>(null);
    const inputId = useId();

    useEffect(() => {
      if (isCustom) inputRef.current?.focus();
    }, [isCustom]);

    const handleCheck = (
      value: string,
      event: React.MouseEvent<HTMLButtonElement>,
    ) => {
      if (onCheck && value.trim()) {
        onCheck(value.trim(), event);
        setInputValue("");
      }
    };

    const handleClose = (event: React.MouseEvent<HTMLButtonElement>) => {
      onClose?.(event);
      setInputValue("");
    };

    const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
      if (event.key === "Enter" && inputValue.trim() && onCheck) {
        event.preventDefault();
        handleCheck(
          inputValue,
          event as unknown as React.MouseEvent<HTMLButtonElement>,
        );
      } else if (event.key === "Escape" && onClose) {
        event.preventDefault();
        handleClose(event as unknown as React.MouseEvent<HTMLButtonElement>);
      }
    };

    return (
      <ChipView
        label={label}
        type={type}
        selected={selected}
        disabled={disabled}
        pressableWhenDisabled={pressableWhenDisabled}
        palette={palette}
        size={size}
        className={className}
        onClick={onClick}
        onCheck={handleCheck}
        onClose={handleClose}
        hasWarning={hasWarning}
        inputId={inputId}
        inputValue={inputValue}
        onInputChange={setInputValue}
        onInputKeyDown={handleKeyDown}
        inputRef={inputRef}
        ariaLabel={
          ariaLabel ??
          (hasWarning ? t("chipMissingWords").replace("{label}", label) : label)
        }
        confirmAriaLabel={t("chipConfirm")}
        typeToAddPlaceholder={t("chipTypeToAdd")}
        closeAriaLabel={t("chipClose")}
        role={role}
        isToggle={isToggle}
      />
    );
  },
);

ChipContainer.displayName = "Chip";

export default ChipContainer;
