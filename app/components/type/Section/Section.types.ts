import type { ReactNode } from "react";

export interface SectionProps {
  /** Category label (16px medium, invert secondary). */
  categoryName: string;
  /** When true, renders the 12px-gapped vertical rail like Figma Section (22002:30757). */
  showRail?: boolean;
  /** Lets a link on the same page jump to this section. */
  id?: string;
  children: ReactNode;
  className?: string;
}
