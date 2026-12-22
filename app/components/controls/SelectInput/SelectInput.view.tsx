import React, { Children, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { getAssetPath, ASSETS } from "../../../../lib/assetUtils";
import SelectDropdown from "./SelectDropdown";
import SelectOption from "../SelectOption";
import type { SelectOptionData } from "./SelectInput.types";

export interface SelectInputViewProps {
  label?: string;
  placeholder: string;
  state: "default" | "active" | "hover" | "focus" | "selected";
  disabled: boolean;
  error: boolean;
  className: string;
  options?: SelectOptionData[];
  children?: ReactNode;
  // Computed props from container
  selectId: string;
  labelId: string;
  isOpen: boolean;
  selectedValue: string;
  displayText: string;
  isFilled: boolean;
  // Callbacks
  onButtonClick: () => void;
  onButtonKeyDown: (_e: React.KeyboardEvent<HTMLButtonElement>) => void;
  onButtonMouseDown?: () => void;
  onButtonFocus?: () => void;
  onButtonBlur?: (_event: React.FocusEvent<HTMLButtonElement>) => void;
  onMenuMouseDown?: (_event: React.MouseEvent<HTMLDivElement>) => void;
  onOptionClick: (_value: string, _text: string) => void;
  // Refs
  selectRef: React.RefObject<HTMLButtonElement>;
  menuRef: React.RefObject<HTMLDivElement>;
  listboxId: string;
  highlightedIndex: number;
  menuStyle: CSSProperties | null;
  // Additional props
  ariaLabelledby?: string;
  ariaInvalid?: boolean;
  // Figma props
  asterisk?: boolean;
  iconHelp?: boolean;
  textOptional?: boolean;
  textData?: boolean;
  iconRight?: boolean;
  textHint?: boolean;
  selectAriaLabel: string;
  listboxLabelledBy?: string;
  hintDefault: string;
}

export function SelectInputView({
  label,
  placeholder: _placeholder,
  state,
  disabled,
  error,
  options,
  children,
  selectId,
  labelId,
  isOpen,
  selectedValue,
  displayText,
  isFilled,
  onButtonClick,
  onButtonKeyDown,
  onButtonMouseDown,
  onButtonFocus,
  onButtonBlur,
  onMenuMouseDown,
  onOptionClick,
  selectRef,
  menuRef,
  listboxId,
  highlightedIndex,
  menuStyle,
  ariaLabelledby,
  ariaInvalid,
  asterisk = false,
  iconHelp = true,
  textOptional = false,
  textData = true,
  iconRight = true,
  textHint = false,
  selectAriaLabel,
  listboxLabelledBy,
  hintDefault,
}: SelectInputViewProps) {
  // Styles based on Figma design
  const containerClasses = "flex flex-col gap-[8px]";
  const labelClasses =
    "text-[14px] leading-[20px] font-medium text-[var(--color-content-default-primary)]";

  // Button styles per Figma
  const getButtonClasses = (): string => {
    const baseClasses = `
      w-full
      h-[44px]
      px-[12px]
      py-[10px]
      text-[16px]
      leading-[24px]
      font-normal
      rounded-[8px]
      border
      border-solid
      flex
      items-center
      justify-between
      gap-[12px]
      transition-all
      duration-200
      focus:outline-none
      focus:ring-0
      cursor-pointer
      appearance-none
      m-0
    `
      .trim()
      .replace(/\s+/g, " ");

    if (disabled) {
      return `${baseClasses} bg-[var(--color-surface-default-secondary)] text-[var(--color-content-invert-tertiary)] border-[var(--color-border-default-secondary)] cursor-not-allowed`;
    }

    if (error) {
      return `${baseClasses} bg-[var(--color-surface-default-primary)] text-[var(--color-content-default-primary)] border-2 border-[var(--color-border-default-utility-negative)]`;
    }

    if (state === "focus") {
      // Focus state: secondary background, tertiary border, with focus ring
      return `${baseClasses} bg-[var(--color-surface-default-secondary)] text-[var(--color-content-default-primary)] border border-solid border-[var(--color-border-default-control)]`;
    }

    if (state === "active" || isOpen) {
      // Active state per Figma: secondary background, tertiary border
      return `${baseClasses} bg-[var(--color-surface-default-secondary)] text-[var(--color-content-default-primary)] border-[var(--color-border-default-control)]`;
    }

    // Default state per Figma: secondary background, primary border (subtle)
    return `${baseClasses} bg-[var(--color-surface-default-secondary)] text-[var(--color-content-default-primary)] border-[var(--color-border-default-control)]`;
  };

  const buttonClasses = getButtonClasses();

  const optionEntries: SelectOptionData[] =
    options && Array.isArray(options)
      ? options
      : Children.toArray(children).flatMap((child) => {
          if (!React.isValidElement(child) || child.type !== "option") {
            return [];
          }
          const optionProps = child.props as {
            value: string;
            children: ReactNode;
          };
          return [
            {
              value: optionProps.value,
              label: String(optionProps.children),
            },
          ];
        });

  const highlightedValue = optionEntries[highlightedIndex]?.value;
  const activeOptionId =
    highlightedValue != null ? `${listboxId}-option-${highlightedIndex}` : undefined;

  // Text color based on filled state
  const textColorClass = disabled
    ? "text-[var(--color-content-invert-tertiary)]"
    : isFilled
      ? "text-[var(--color-content-default-primary)]"
      : "text-[var(--color-content-default-tertiary)]";

  const chevronClasses = `w-5 h-5 text-[var(--color-content-default-secondary)] transition-transform duration-200 ${
    isOpen ? "rotate-180" : ""
  }`;

  return (
    <div className={containerClasses}>
      {label && (
        <div className="flex flex-wrap gap-[var(--space-100)_var(--space-200)] items-baseline pr-[var(--space-100)] relative shrink-0 w-full">
          <div className="flex gap-[var(--space-050)] items-center relative shrink-0">
            <label id={labelId} className={labelClasses}>
              {label}
            </label>
            {asterisk && (
              <span className="text-[var(--color-content-default-negative-primary)] text-xx-small-label">
                *
              </span>
            )}
            {iconHelp && (
              <div className="relative shrink-0 size-[12px]">
                {/* eslint-disable-next-line @next/next/no-img-element -- icon asset */}
                <img
                  src={getAssetPath(ASSETS.ICON_HELP)}
                  alt="Help"
                  className="block max-w-none size-full"
                />
              </div>
            )}
          </div>
          {textOptional && (
            <span className="text-[var(--color-content-default-tertiary)] text-xx-small-paragraph">
              Optional text
            </span>
          )}
        </div>
      )}
      <div className="relative">
        <button
          ref={selectRef}
          id={selectId}
          disabled={disabled}
          className={buttonClasses}
          aria-labelledby={ariaLabelledby}
          aria-invalid={ariaInvalid}
          aria-expanded={isOpen}
          aria-haspopup="listbox"
          aria-controls={isOpen ? listboxId : undefined}
          onClick={onButtonClick}
          onKeyDown={onButtonKeyDown}
          onMouseDown={onButtonMouseDown}
          onFocus={onButtonFocus}
          onBlur={onButtonBlur}
        >
          <span
            className={`flex-1 text-left ${iconRight ? "pr-[32px]" : ""} ${textColorClass}`}
          >
            {textData ? displayText : _placeholder}
          </span>
          {iconRight && (
            <div className="flex items-center justify-center shrink-0">
              <svg
                className={chevronClasses}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            </div>
          )}
        </button>
        {state === "focus" && (
          <div
            className="absolute border-2 border-solid border-[var(--color-border-invert-primary)] inset-0 rounded-[8px] shadow-[0px_0px_0px_2px_var(--color-border-default-primary)] pointer-events-none z-10"
            aria-hidden="true"
          />
        )}

        {isOpen && menuStyle && typeof document !== "undefined"
          ? createPortal(
              <div
                ref={menuRef}
                className="fixed z-[10050]"
                style={menuStyle}
                onMouseDown={onMenuMouseDown}
              >
                <SelectDropdown
                  id={listboxId}
                  ariaLabel={listboxLabelledBy ? undefined : selectAriaLabel}
                  ariaLabelledBy={listboxLabelledBy}
                  ariaActiveDescendant={activeOptionId}
                >
                  {optionEntries.map((option, index) => (
                    <SelectOption
                      key={option.value}
                      id={`${listboxId}-option-${index}`}
                      selected={option.value === selectedValue}
                      highlighted={index === highlightedIndex}
                      size="medium"
                      onClick={() => onOptionClick(option.value, option.label)}
                    >
                      {option.label}
                    </SelectOption>
                  ))}
                </SelectDropdown>
              </div>,
              selectRef.current?.closest('[role="dialog"]') ?? document.body,
            )
          : null}
      </div>
      {textHint && (
        <div className="flex items-start relative shrink-0 w-full">
          <p
            className={`flex-[1_0_0] text-x-small-paragraph min-h-px min-w-px relative ${
              ariaInvalid
                ? "text-[color:var(--color-content-default-negative-primary)]"
                : "text-[color:var(--color-content-default-tertiary)]"
            }`}
          >
            {hintDefault}
          </p>
        </div>
      )}
    </div>
  );
}
