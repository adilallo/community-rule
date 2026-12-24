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
    <a {...props} href={href} onClick={onClick} data-figma-node="5944-15738">
      {children}
    </a>
  );
}

MenuItemView.displayName = "MenuItemView";

export default memo(MenuItemView);
