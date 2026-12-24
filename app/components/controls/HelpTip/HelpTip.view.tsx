"use client";

import Icon from "../../asset/icon";
import type { HelpTipViewProps } from "./HelpTip.types";

export function HelpTipView({
  children,
  tip,
  tipId,
  open,
  buttonLabel,
  className,
  anchorRef,
  buttonRef,
  tipRef,
  onPointerEnter,
  onPointerLeave,
  onPointerDown,
  onFocus,
  onBlur,
  onClick,
}: HelpTipViewProps) {
  return (
    <span className={className} data-figma-node="27214:564184">
      {/* The icon sits in this padding with no width of its own. That is what
          stops it from wrapping to a line without the last word. */}
      <span className="pr-[22px]">{children}</span>
      <span
        ref={anchorRef}
        className="-ml-4 inline-block size-4 align-[-0.15em]"
        onPointerEnter={onPointerEnter}
        onPointerLeave={onPointerLeave}
      >
        <button
          ref={buttonRef}
          type="button"
          aria-label={buttonLabel}
          aria-describedby={tipId}
          onPointerDown={onPointerDown}
          onFocus={onFocus}
          onBlur={onBlur}
          onClick={onClick}
          className={`relative block size-4 cursor-pointer rounded-full outline-none before:absolute before:-inset-1 hover:text-[color:var(--color-content-default-primary)] focus-visible:shadow-[var(--shadow-focus-default)] ${
            open
              ? "text-[color:var(--color-content-default-primary)]"
              : "text-[color:var(--color-content-default-tertiary)]"
          }`}
        >
          <Icon name="help" size={16} className="block" />
        </button>
        {/* The strips above and below bridge the gap to the icon, so the
            pointer can cross it without closing the tip. */}
        <span
          ref={tipRef}
          id={tipId}
          role="tooltip"
          popover="manual"
          hidden={!open}
          className="fixed inset-auto m-0 overflow-visible whitespace-normal rounded-[var(--radius-300)] border border-solid border-[var(--color-border-default-tertiary)] bg-[var(--color-surface-default-tertiary)] px-[var(--space-300)] py-[var(--space-200)] text-left text-x-small-paragraph text-[color:var(--color-content-default-primary)] before:absolute before:inset-x-0 before:-top-[11px] before:h-[10px] after:absolute after:inset-x-0 after:-bottom-[11px] after:h-[10px]"
        >
          {tip}
        </span>
      </span>
    </span>
  );
}

HelpTipView.displayName = "HelpTipView";
