import type {
  MenuItemPaletteValue,
  MenuItemSizeValue,
} from "../../../../lib/propNormalization";

export interface MenuItemProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  href?: string;
  children?: React.ReactNode;
  /**
   * Default is yellow on dark, Inverse is black on a light tab. To change it
   * at a breakpoint, add the utility to `className`: `md:menu-item-default`.
   * @default "default"
   */
  palette?: MenuItemPaletteValue;
  /**
   * Menu item size. To change it at a breakpoint, add the size utility to
   * `className`: `lg:menu-item-l`.
   * @default "X Small"
   */
  size?: MenuItemSizeValue;
  /**
   * The page the reader is on (Figma `Selected`).
   * @default false
   */
  selected?: boolean;
  disabled?: boolean;
  className?: string;
  ariaLabel?: string;
}

export interface MenuItemViewProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string;
  disabled: boolean;
  className: string;
}
