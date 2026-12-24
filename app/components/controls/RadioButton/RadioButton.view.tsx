import type { RadioButtonViewProps } from "./RadioButton.types";

export function RadioButtonView({
  radioId,
  labelId,
  subtextId,
  checked,
  defaultChecked,
  palette,
  disabled,
  label,
  subtext,
  name,
  value,
  className,
  ariaLabel,
  onChange,
}: RadioButtonViewProps) {
  const inverse = palette === "inverse";

  return (
    <label
      className={`inline-flex max-w-full min-w-0 items-start gap-[var(--space-200)] select-none ${
        disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"
      } ${className}`}
      data-figma-node="5944-59666"
    >
      <span className="relative inline-flex shrink-0">
        <input
          id={radioId}
          type="radio"
          name={name}
          value={value}
          checked={checked}
          defaultChecked={defaultChecked}
          disabled={disabled}
          onChange={onChange}
          aria-label={ariaLabel}
          aria-labelledby={label && !ariaLabel ? labelId : undefined}
          aria-describedby={label && subtext ? subtextId : undefined}
          className="absolute inset-0 z-[1] m-0 size-full cursor-inherit opacity-0"
        />
        <span
          aria-hidden="true"
          className={`choice-box rounded-full ${inverse ? "choice-box-inverse" : ""}`}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            focusable="false"
          >
            <circle cx="8" cy="8" r="8" fill="currentColor" />
          </svg>
        </span>
      </span>
      {label ? (
        <span className="flex min-w-0 flex-1 flex-col items-start gap-[var(--space-100)] pt-[var(--space-050)] text-small-paragraph break-words">
          <span
            id={labelId}
            className={
              inverse
                ? "text-[color:var(--color-content-invert-primary)]"
                : "text-[color:var(--color-content-default-primary)]"
            }
          >
            {label}
          </span>
          {subtext ? (
            <span
              id={subtextId}
              className={
                inverse
                  ? "text-[color:var(--color-content-invert-secondary)]"
                  : "text-[color:var(--color-content-default-tertiary)]"
              }
            >
              {subtext}
            </span>
          ) : null}
        </span>
      ) : null}
    </label>
  );
}
