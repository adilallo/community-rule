"use client";

import { forwardRef, memo } from "react";

interface SelectDropdownProps extends React.HTMLAttributes<HTMLDivElement> {
  className?: string;
  children?: React.ReactNode;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  ariaActiveDescendant?: string;
}

const SelectDropdown = forwardRef<HTMLDivElement, SelectDropdownProps>(
  (
    {
      className = "",
      children,
      ariaLabel,
      ariaLabelledBy,
      ariaActiveDescendant,
      ...props
    },
    ref,
  ) => {
    const menuClasses = `
      bg-[var(--color-surface-default-primary)]
      text-[var(--color-content-default-primary)]
      border border-[var(--color-border-default-tertiary)]
      rounded-[var(--radius-400)]
      shadow-lg
      p-[4px]
      w-full
      min-w-[200px]
      ${className}
    `
      .trim()
      .replace(/\s+/g, " ");

    return (
      <div
        ref={ref}
        className={menuClasses}
        role="listbox"
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        aria-activedescendant={ariaActiveDescendant}
        {...props}
      >
        {children}
      </div>
    );
  },
);

SelectDropdown.displayName = "SelectDropdown";

export default memo(SelectDropdown);
