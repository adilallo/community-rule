import type { ReactNode } from "react";
import type { SectionMenuItem } from "../../navigation/SectionMenu";

export interface SectionProps {
  /** Category label (16px medium, invert secondary). */
  categoryName: string;
  id?: string;
  /** The page's sections. The name then becomes a button that lists them. */
  menuSections?: readonly SectionMenuItem[];
  children: ReactNode;
  className?: string;
}
