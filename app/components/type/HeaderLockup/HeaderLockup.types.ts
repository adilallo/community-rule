import type { ReactNode } from "react";
import type {
  HeaderLockupJustificationValue,
  HeaderLockupPaletteValue,
  HeaderLockupSizeValue,
} from "../../../../lib/propNormalization";

export interface HeaderLockupProps {
  /**
   * Title text (required)
   */
  title: string;
  /**
   * Description (optional). String for plain copy, or ReactNode for rich inline content (e.g. linked words).
   */
  description?: ReactNode;
  /**
   * Text justification.
   */
  justification?: HeaderLockupJustificationValue;
  /**
   * Size variant.
   */
  size?: HeaderLockupSizeValue;
  /**
   * Palette. default = light text (dark bg); inverse = dark text (light bg).
   */
  palette?: HeaderLockupPaletteValue;
  /**
   * Optional DOM id for the title `h1` (e.g. skip-link / `aria-labelledby` targets).
   */
  titleId?: string;
  /** Layout classes; `md:lockup-l` changes the size at a breakpoint. */
  className?: string;
}

export interface HeaderLockupViewProps {
  title: string;
  description?: ReactNode;
  justification: HeaderLockupJustificationValue;
  size: HeaderLockupSizeValue;
  palette: HeaderLockupPaletteValue;
  titleId?: string;
  className: string;
}
