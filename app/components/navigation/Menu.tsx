import { memo } from "react";
import type { MenuSizeValue } from "../../../lib/propNormalization";

export type { MenuSizeValue };

interface MenuProps extends React.HTMLAttributes<HTMLDivElement> {
  children?: React.ReactNode;
  className?: string;
  /**
   * Menu size. Uses Figma format: "X Small", "Small", "Medium", "Large", "X Large".
   * @default "X Small"
   */
  size?: MenuSizeValue;
}

const GAP_CLASS: Record<MenuSizeValue, string> = {
  "X Small": "gap-px",
  Small: "gap-[var(--space-100)]",
  Medium: "gap-[var(--space-100)]",
  Large: "gap-[var(--space-300)]",
  "X Large": "gap-[var(--space-300)]",
};

/**
 * Figma: "Navigation / Menu" (5944:15716). A row of links with no role of its
 * own: a `menubar` promises arrow keys that plain links do not have.
 */
const Menu = memo<MenuProps>(
  ({ children, className = "", size = "X Small", ...props }) => (
    <div
      className={`flex items-center p-[var(--space-100)] ${GAP_CLASS[size]} ${className}`}
      data-figma-node="5944-15716"
      {...props}
    >
      {children}
    </div>
  ),
);

Menu.displayName = "Menu";

export default Menu;
