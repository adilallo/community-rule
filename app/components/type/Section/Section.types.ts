import type { ReactNode } from "react";

export interface SectionProps {
  /** Category label (16px medium, invert secondary). */
  categoryName: string;
  /** Lets a link on the same page jump to this section. */
  id?: string;
  children: ReactNode;
  className?: string;
}
