import type { CheckboxViewProps } from "./Checkbox.types";

/** Filled check from Control / Checkbox Button checked Default (10621:54712). */
function CheckGlyph({ color }: { color: string }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
      className="block"
    >
      <path
        d="M6.36667 11.7692L2.81027 8.21282L3.52308 7.50002L6.36667 10.3436L12.4769 4.23335L13.1897 4.94615L6.36667 11.7692Z"
        fill={color}
      />
    </svg>
  );
}

export function CheckboxView({
  checkboxId,
  labelId,
  checked,
  disabled,
  label,
  subtext,
  subtextId,
  name,
  value,
  className,
  combinedBoxStyles,
  labelColor,
  subtextColor,
  checkColor,
  ariaLabel,
  onChange,
}: CheckboxViewProps) {
  return (
    <label
      className={`inline-flex max-w-full min-w-0 items-start gap-[8px] select-none ${
        disabled ? "opacity-60 cursor-not-allowed" : "cursor-pointer"
      } ${className}`}
    >
      <span className="relative inline-flex size-[24px] shrink-0">
        <input
          id={checkboxId}
          type="checkbox"
          name={name}
          value={value}
          checked={checked}
          disabled={disabled}
          onChange={onChange}
          aria-label={ariaLabel}
          aria-labelledby={label && !ariaLabel ? labelId : undefined}
          aria-describedby={subtext && subtextId ? subtextId : undefined}
          className="peer absolute inset-0 z-[1] m-0 size-full cursor-inherit opacity-0 disabled:cursor-not-allowed"
        />
        <span
          aria-hidden="true"
          className={`${combinedBoxStyles} pointer-events-none p-[4px] peer-focus-visible:border-transparent peer-focus-visible:shadow-[var(--shadow-focus-invert)] peer-focus-visible:outline-none`}
        >
          {checked ? <CheckGlyph color={checkColor} /> : null}
        </span>
      </span>
      {label ? (
        <span className="flex min-w-0 flex-1 flex-col items-start gap-[4px] pt-[2px]">
          <span
            id={labelId}
            className="min-w-0 text-[14px] leading-[20px] whitespace-normal break-words"
            style={{ color: labelColor }}
          >
            {label}
          </span>
          {subtext ? (
            <span
              id={subtextId}
              className="min-w-0 text-[14px] leading-[20px] whitespace-normal break-words"
              style={{ color: subtextColor }}
            >
              {subtext}
            </span>
          ) : null}
        </span>
      ) : null}
    </label>
  );
}
