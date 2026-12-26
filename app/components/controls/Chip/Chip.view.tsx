"use client";

import { memo } from "react";
import Icon from "../../asset/icon/Icon";
import Button from "../../buttons/Button";
import type { ChipViewProps } from "./Chip.types";

const SIZE_CLASS = {
  s: "min-h-[30px] h-auto p-[var(--space-200)] gap-[var(--space-050)] text-x-small-label [--edge:1.25px]",
  m: "min-h-[44px] h-auto p-[var(--space-300)] gap-[var(--space-150)] text-medium-label [--edge:2px]",
} as const;

const PALETTE_CLASS = {
  default: {
    unselected:
      "text-[color:var(--color-content-default-brand-primary)] outline-[var(--color-border-default-control)] hover:outline-[var(--color-border-default-brand-primary)] hover:[--edge:1.5px]",
    selected:
      "bg-[var(--color-surface-invert-brand-primary)] text-[color:var(--color-content-invert-primary)] outline-[var(--color-border-default-brand-primary)] hover:[--edge:1.5px]",
    disabled:
      "bg-[var(--color-surface-default-secondary)] text-[color:var(--color-content-invert-tertiary)] outline-transparent",
    focus: "focus-visible:shadow-[var(--shadow-focus-default)]",
  },
  inverse: {
    unselected:
      "text-[color:var(--color-content-invert-primary)] outline-[var(--color-border-default-primary)] hover:outline-[var(--color-border-invert-brand-primary)] hover:[--edge:1.5px]",
    selected:
      "bg-[var(--color-surface-default-semi-opaque)] text-[color:var(--color-content-invert-primary)] outline-[var(--color-border-default-primary)] hover:outline-[var(--color-border-invert-brand-primary)] hover:[--edge:1.5px]",
    disabled:
      "bg-[var(--color-surface-invert-tertiary)] text-[color:var(--color-content-default-tertiary)] outline-transparent",
    focus: "focus-visible:shadow-[var(--shadow-focus-invert)]",
  },
} as const;

const EDGE_CLASS =
  "outline-solid outline-[length:var(--edge)] outline-offset-[calc(var(--edge)*-1)]";

function CustomChip({
  size,
  className,
  inputId,
  inputValue,
  onInputChange,
  onInputKeyDown,
  inputRef,
  onCheck,
  onClose,
  confirmAriaLabel,
  typeToAddPlaceholder,
  closeAriaLabel,
}: ChipViewProps) {
  const iconClass = "text-[color:var(--color-content-default-brand-primary)]";
  return (
    <div
      className={`inline-flex max-w-full items-center rounded-[var(--radius-full)] bg-[var(--color-surface-default-secondary)] [--edge:1.5px] ${EDGE_CLASS} outline-transparent hover:outline-[var(--color-border-default-brand-primary)] has-[input:focus-visible]:shadow-[var(--shadow-focus-default)] ${
        size === "s"
          ? "gap-[var(--space-200)] px-[var(--space-100)] py-[3px]"
          : "gap-[var(--space-300)] px-[var(--space-150)] py-[var(--space-250)]"
      } ${className}`}
    >
      <Button
        buttonType="ghost"
        size="xsmall"
        hasText={false}
        leadingIcon={<Icon name="check" className={iconClass} />}
        ariaLabel={confirmAriaLabel}
        disabled={!inputValue.trim()}
        onClick={(event) => {
          event.stopPropagation();
          onCheck(inputValue, event as React.MouseEvent<HTMLButtonElement>);
        }}
      />
      <label htmlFor={inputId} className="sr-only">
        {typeToAddPlaceholder}
      </label>
      <input
        ref={inputRef}
        id={inputId}
        type="text"
        value={inputValue}
        onChange={(event) => onInputChange(event.target.value)}
        onKeyDown={onInputKeyDown}
        placeholder={typeToAddPlaceholder}
        className={`min-w-0 flex-1 border-none bg-transparent text-[color:var(--color-content-default-primary)] caret-[var(--color-content-default-brand-secondary)] outline-none placeholder:text-[color:var(--color-content-default-tertiary)] ${
          size === "s" ? "text-x-small-paragraph" : "text-medium-paragraph"
        }`}
      />
      <Button
        buttonType="ghost"
        size="xsmall"
        hasText={false}
        leadingIcon={<Icon name="close" className={iconClass} />}
        ariaLabel={closeAriaLabel}
        onClick={(event) => {
          event.stopPropagation();
          onClose(event as React.MouseEvent<HTMLButtonElement>);
        }}
      />
    </div>
  );
}

function ChipView(props: ChipViewProps) {
  const {
    label,
    type,
    selected,
    disabled,
    pressableWhenDisabled,
    palette,
    size,
    className,
    onClick,
    hasWarning,
    ariaLabel,
    role,
    isToggle,
  } = props;

  if (type === "custom") return <CustomChip {...props} />;

  const paletteClass = PALETTE_CLASS[palette];
  const look = selected ? "selected" : disabled ? "disabled" : "unselected";

  return (
    <button
      type="button"
      disabled={disabled && !pressableWhenDisabled}
      aria-disabled={(disabled && pressableWhenDisabled) || undefined}
      onClick={onClick}
      aria-label={ariaLabel}
      {...(role === "radio"
        ? { role, "aria-checked": selected }
        : { "aria-pressed": isToggle ? selected : undefined })}
      className={`inline-flex max-w-full items-center justify-center rounded-[var(--radius-full)] ${EDGE_CLASS} motion-change ${
        !disabled
          ? "cursor-pointer"
          : pressableWhenDisabled
            ? "cursor-default forced-colors:text-[GrayText]"
            : "pointer-events-none"
      } ${SIZE_CLASS[size]} ${paletteClass[look]} ${paletteClass.focus} ${
        selected ? "forced-colors:forced-selected" : ""
      } ${className}`}
    >
      {hasWarning ? (
        <Icon
          name="warning"
          size={size === "s" ? 21 : 16}
          // The icon is taller than a small label; the chip stays 30 high.
          className={`shrink-0 ${size === "s" ? "-my-[4px] mr-[var(--space-050)]" : ""}`}
        />
      ) : null}
      <span className="min-w-0 whitespace-normal break-words">{label}</span>
    </button>
  );
}

ChipView.displayName = "ChipView";

export default memo(ChipView);
