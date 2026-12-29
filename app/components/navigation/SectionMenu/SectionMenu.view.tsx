"use client";

import { memo } from "react";
import Icon from "../../asset/icon";
import Popover from "../../modals/Popover";
import type { SectionMenuViewProps } from "./SectionMenu.types";

export const SectionMenuView = memo(function SectionMenuView({
  sections,
  currentId,
  isHeading = false,
  className = "",
  menuId,
  menuLabel,
  isOpen,
  opensUp,
  menuMaxHeight,
  rootRef,
  buttonRef,
  listRef,
  onToggle,
  onChoose,
  onKeyDown,
}: SectionMenuViewProps) {
  const button = (
    <button
      ref={buttonRef}
      type="button"
      aria-haspopup="menu"
      aria-expanded={isOpen}
      aria-controls={isOpen ? menuId : undefined}
      onClick={onToggle}
      className={`relative flex max-w-full cursor-pointer items-center gap-[var(--space-100)] rounded-[var(--radius-100)] text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current after:absolute after:inset-x-0 after:top-1/2 after:h-full after:min-h-11 after:-translate-y-1/2 after:content-[''] ${className}`}
    >
      <span className={`min-w-0 ${isHeading ? "break-words" : "truncate"}`}>
        {sections.find((section) => section.id === currentId)?.label}
      </span>
      <Icon
        name="arrow_drop_down"
        size={20}
        className="shrink-0 print:hidden"
      />
    </button>
  );

  return (
    <div
      ref={rootRef}
      className="relative flex min-w-0 max-w-full items-center"
      onKeyDown={onKeyDown}
    >
      {isHeading ? <h2 className="m-0 min-w-0">{button}</h2> : button}
      {isOpen ? (
        <Popover
          id={menuId}
          menuAriaLabel={menuLabel}
          className={`motion-fade absolute left-[calc(var(--space-400)*-1)] z-30 print:hidden ${opensUp ? "bottom-[calc(100%+4px)]" : "top-[calc(100%+4px)]"}`}
        >
          <div
            ref={listRef}
            className="scrollbar-design w-[256px] overflow-y-auto overscroll-contain md:w-[240px]"
            style={{ maxHeight: menuMaxHeight }}
          >
            {sections.map((section, index) => {
              const isCurrent = section.id === currentId;
              return (
                <button
                  key={section.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={isCurrent}
                  tabIndex={-1}
                  onClick={() => onChoose(section.id)}
                  className={`flex min-h-12 w-full cursor-pointer items-center gap-[var(--space-200)] px-[4px] py-[11px] text-left text-medium-paragraph text-[var(--color-content-default-primary)] hover:bg-[var(--color-surface-default-tertiary)] focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--color-border-invert-primary)] ${index < sections.length - 1 ? "border-b border-solid border-[var(--color-border-default-tertiary)]" : ""}`}
                >
                  <Icon
                    name="check"
                    size={20}
                    className={`shrink-0 ${isCurrent ? "" : "invisible"}`}
                  />
                  <span
                    className={`min-w-0 flex-1 break-words ${isCurrent ? "font-semibold" : ""}`}
                  >
                    {section.label}
                  </span>
                </button>
              );
            })}
          </div>
        </Popover>
      ) : null}
    </div>
  );
});

SectionMenuView.displayName = "SectionMenuView";
