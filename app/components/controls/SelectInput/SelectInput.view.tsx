import { createPortal } from "react-dom";
import Icon from "../../asset/icon";
import InputLabel from "../../type/InputLabel";
import SelectOption from "../SelectOption";
import SelectDropdown from "./SelectDropdown";
import type { SelectInputViewProps } from "./SelectInput.types";

export function SelectInputView({
  label,
  hasAsterisk,
  hasHelpIcon,
  hasOptionalText,
  hint,
  hintId,
  disabled,
  error,
  className,
  options,
  selectId,
  labelId,
  listboxId,
  isOpen,
  selectedValue,
  displayText,
  isFilled,
  highlightedIndex,
  menuStyle,
  ariaLabelledby,
  listboxAriaLabel,
  listboxLabelledBy,
  onButtonClick,
  onButtonKeyDown,
  onButtonBlur,
  onMenuMouseDown,
  onOptionClick,
  selectRef,
  menuRef,
}: SelectInputViewProps) {
  const activeOptionId = options[highlightedIndex]
    ? `${listboxId}-option-${highlightedIndex}`
    : undefined;

  return (
    <div
      className={`flex w-full min-w-0 flex-col gap-[var(--space-200)] ${className}`}
      data-figma-node="6287:7135"
    >
      {label ? (
        <InputLabel
          id={labelId}
          label={label}
          hasAsterisk={hasAsterisk}
          hasHelpIcon={hasHelpIcon}
          hasOptionalText={hasOptionalText}
          tone="primary"
        />
      ) : null}
      <button
        ref={selectRef}
        id={selectId}
        type="button"
        disabled={disabled}
        className="field flex h-11 cursor-pointer items-center justify-between gap-[var(--space-300)] px-[var(--space-300)] text-left"
        aria-labelledby={ariaLabelledby}
        aria-describedby={hintId}
        aria-invalid={error || undefined}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-controls={isOpen ? listboxId : undefined}
        onClick={onButtonClick}
        onKeyDown={onButtonKeyDown}
        onBlur={onButtonBlur}
      >
        <span
          className={`min-w-0 flex-1 truncate ${
            isFilled || disabled
              ? ""
              : "text-[color:var(--color-content-default-tertiary)]"
          }`}
        >
          {displayText}
        </span>
        <Icon
          name="expand_more"
          size={20}
          className={`shrink-0 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
        />
      </button>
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
                ariaLabel={listboxLabelledBy ? undefined : listboxAriaLabel}
                ariaLabelledBy={listboxLabelledBy}
                ariaActiveDescendant={activeOptionId}
              >
                {options.map((option, index) => (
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
  );
}
