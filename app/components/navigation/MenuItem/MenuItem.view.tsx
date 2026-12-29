import Link from "next/link";
import { memo } from "react";
import type { MenuItemViewProps } from "./MenuItem.types";

function MenuItemView({
  href,
  disabled,
  children,
  onClick,
  ...props
}: MenuItemViewProps) {
  if (disabled) {
    return (
      <span {...props} data-figma-node="5944-15738" aria-disabled="true">
        {children}
      </span>
    );
  }

  return (
    <Link
      {...props}
      href={href}
      onClick={onClick}
      data-figma-node="5944-15738"
    >
      {children}
    </Link>
  );
}

MenuItemView.displayName = "MenuItemView";

export default memo(MenuItemView);
