"use client";

import { forwardRef, memo, useCallback } from "react";
import { SelectOptionView } from "./SelectOption.view";
import type { SelectOptionProps } from "./SelectOption.types";

/**
 * Figma: "Control / SelectOption". Single option row rendered
 * inside `SelectInput`'s dropdown menu.
 */
const SelectOptionContainer = forwardRef<HTMLDivElement, SelectOptionProps>(
  (
    {
      children,
      selected = false,
      highlighted = false,
      disabled = false,
      className = "",
      id,
      onClick,
      size: sizeProp = "medium",
      ...props
    },
    ref,
  ) => {
    const size = sizeProp;
    const getTextSize = (): string => {
      switch (size) {
        case "small":
          return "text-xx-small-paragraph";
        case "medium":
          return "text-small-paragraph";
        case "large":
          return "text-medium-paragraph";
        default:
          return "text-small-paragraph";
      }
    };

    const itemClasses = `
      flex items-center justify-between
      min-h-11 px-[8px] py-2
      text-[var(--color-content-default-primary)]
      ${getTextSize()}
      cursor-pointer
      transition-colors duration-150
      ${
        selected
          ? "bg-[var(--color-surface-default-secondary)] rounded-[var(--radius-300)]"
          : ""
      }
      ${
        highlighted
          ? "outline outline-2 outline-offset-[-2px] outline-[var(--color-border-invert-primary)] rounded-[var(--radius-200)]"
          : ""
      }
      ${
        disabled
          ? "opacity-50 cursor-not-allowed"
          : "hover:bg-[var(--color-surface-default-tertiary)] hover:rounded-[var(--radius-300)]"
      }
      ${className}
    `
      .trim()
      .replace(/\s+/g, " ");

    const handleClick = useCallback(
      (e: React.MouseEvent<HTMLDivElement>) => {
        if (!disabled && onClick) {
          onClick(e);
        }
      },
      [disabled, onClick],
    );

    const handleKeyDown = useCallback(
      (e: React.KeyboardEvent<HTMLDivElement>) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          if (!disabled && onClick) {
            onClick(e);
          }
        }
      },
      [disabled, onClick],
    );

    return (
      <SelectOptionView
        ref={ref}
        selected={selected}
        disabled={disabled}
        className={className}
        itemClasses={itemClasses}
        optionId={id}
        handleClick={handleClick}
        handleKeyDown={handleKeyDown}
        {...props}
      >
        {children}
      </SelectOptionView>
    );
  },
);

SelectOptionContainer.displayName = "SelectOption";

export default memo(SelectOptionContainer);
