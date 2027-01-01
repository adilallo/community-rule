import Icon from "../../asset/icon";
import ListItem from "../../layout/ListItem";
import Popover from "../Popover";
import type { ModalHeaderProps } from "./ModalHeader.types";

/** Drawn 24px; the pseudo-element makes a 44px touch target on phones. */
const iconButtonClass =
  "relative flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[var(--color-surface-default-secondary)] text-[color:var(--color-content-default-primary)] outline-none focus-visible:shadow-[var(--shadow-focus-default)] max-md:before:absolute max-md:before:-inset-[10px]";

export function ModalHeaderView({
  onClose,
  onBack,
  action,
  onMoreOptions,
  showCloseButton = true,
  showMoreOptionsButton = true,
  closeButtonAriaLabel,
  backAriaLabel,
  moreOptionsAriaLabel,
  menuAriaLabel,
  menuItems = [],
  menuId,
  menuOpen = false,
  onToggleMenu,
  onMenuItemClick,
  className = "",
}: ModalHeaderProps) {
  const hasMenu = menuItems.length > 0;

  return (
    <div
      className={`relative z-[2] flex min-h-12 items-center justify-between rounded-t-[inherit] border-b border-[var(--color-border-default-secondary)] bg-[var(--color-surface-default-primary)] px-5 md:px-6 ${className}`}
    >
      {onBack ? (
        <button
          type="button"
          onClick={onBack}
          className={iconButtonClass}
          aria-label={backAriaLabel}
        >
          <Icon name="arrow_back" size={12} />
        </button>
      ) : showCloseButton ? (
        <button
          type="button"
          onClick={onClose}
          className={iconButtonClass}
          aria-label={closeButtonAriaLabel}
        >
          <Icon name="close" size={12} />
        </button>
      ) : null}

      {action ? <div className="ml-auto flex min-w-0">{action}</div> : null}

      {showMoreOptionsButton && (
        <button
          type="button"
          onClick={hasMenu ? onToggleMenu : onMoreOptions}
          className={`${iconButtonClass} ml-auto`}
          aria-label={moreOptionsAriaLabel}
          aria-haspopup={hasMenu ? "menu" : undefined}
          aria-expanded={hasMenu ? menuOpen : undefined}
          aria-controls={hasMenu ? menuId : undefined}
        >
          <svg
            width="12"
            height="12"
            viewBox="0 0 16 16"
            fill="none"
            aria-hidden
          >
            <circle cx="4" cy="8" r="1.5" fill="currentColor" />
            <circle cx="8" cy="8" r="1.5" fill="currentColor" />
            <circle cx="12" cy="8" r="1.5" fill="currentColor" />
          </svg>
        </button>
      )}
      {showMoreOptionsButton && hasMenu && menuOpen ? (
        <div className="absolute right-5 top-11 z-[300] md:right-6">
          <Popover id={menuId} menuAriaLabel={menuAriaLabel}>
            {menuItems.map((item, index) => (
              <ListItem
                key={item.id}
                showDivider={index < menuItems.length - 1}
                leadingIcon={item.leadingIcon}
                label={item.label}
                variant={item.variant}
                onClick={() => onMenuItemClick?.(item)}
              />
            ))}
          </Popover>
        </div>
      ) : null}
    </div>
  );
}
