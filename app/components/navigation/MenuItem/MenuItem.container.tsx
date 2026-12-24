"use client";

/**
 * Figma: ".utility / Menu Item" (5944:15738)
 */

import { memo } from "react";
import MenuItemView from "./MenuItem.view";
import type { MenuItemProps } from "./MenuItem.types";
import type {
  MenuItemPaletteValue,
  MenuItemSizeValue,
} from "../../../../lib/propNormalization";

const SIZE_CLASS: Record<MenuItemSizeValue, string> = {
  "X Small": "menu-item-xs",
  Small: "menu-item-s",
  Medium: "menu-item-m",
  Large: "menu-item-l",
  "X Large": "menu-item-xl",
};

const PALETTE_CLASS: Record<MenuItemPaletteValue, string> = {
  default: "menu-item-default",
  inverse: "menu-item-inverse",
};

// `after:` keeps the target 24px tall under the 16px X Small label.
const BASE_CLASS =
  "relative inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-[var(--radius-full)] font-inter text-[var(--menu-item-label)] outline-solid outline-[length:var(--menu-item-edge)] outline-offset-[var(--menu-item-edge-offset)] transition-[transform,background-color,box-shadow] duration-150 ease-out after:absolute after:inset-x-0 after:top-1/2 after:h-full after:min-h-6 after:-translate-y-1/2 after:content-['']";

const LINK_CLASS =
  "cursor-pointer hover:bg-[var(--menu-item-fill)] focus-visible:shadow-[var(--menu-item-ring)] active:scale-[0.98]";

const MenuItemContainer = memo<MenuItemProps>(
  ({
    href = "#",
    palette = "default",
    size = "X Small",
    selected = false,
    disabled = false,
    className = "",
    ariaLabel,
    children,
    ...props
  }) => {
    const combinedStyles = [
      BASE_CLASS,
      SIZE_CLASS[size],
      PALETTE_CLASS[palette],
      selected
        ? "outline-[var(--menu-item-line)] forced-colors:outline-[Highlight]"
        : "outline-transparent forced-colors:outline-[Canvas]",
      disabled ? "cursor-not-allowed opacity-50" : LINK_CLASS,
      className,
    ].join(" ");

    return (
      <MenuItemView
        {...props}
        href={href}
        disabled={disabled}
        className={combinedStyles}
        aria-label={ariaLabel}
        aria-current={selected ? "page" : undefined}
      >
        {children}
      </MenuItemView>
    );
  },
);

MenuItemContainer.displayName = "MenuItem";

export default MenuItemContainer;
