import { forwardRef } from "react";
import type { SwitchViewProps } from "./Switch.types";

export const SwitchView = forwardRef<HTMLButtonElement, SwitchViewProps>(
  ({ switchId, on, text, className, switchAriaLabel, ...rest }, ref) => (
    <div
      className="flex items-center gap-[var(--space-200)]"
      data-figma-node="5944-60858"
    >
      <button
        ref={ref}
        id={switchId}
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={switchAriaLabel}
        className={`flex h-[var(--space-600)] w-[var(--space-1000)] shrink-0 cursor-pointer items-center rounded-full p-[var(--space-050)] outline-none transition-colors duration-200 focus-visible:shadow-[var(--shadow-focus-invert)] disabled:cursor-not-allowed disabled:opacity-60 forced-colors:border forced-colors:p-px ${
          on
            ? "bg-[var(--color-surface-invert-tertiary)] forced-colors:forced-selected"
            : "bg-[var(--color-surface-default-tertiary)]"
        } ${className}`}
        {...rest}
      >
        <span
          className={`size-[var(--space-500)] rounded-full bg-[var(--color-gray-000)] transition-transform duration-200 forced-colors:bg-[ButtonText] ${
            on
              ? "translate-x-[var(--space-400)] forced-colors:bg-[HighlightText]"
              : ""
          }`}
        />
      </button>
      {text ? (
        <span className="text-small-paragraph text-[color:var(--color-content-default-primary)]">
          {text}
        </span>
      ) : null}
    </div>
  ),
);

SwitchView.displayName = "SwitchView";
