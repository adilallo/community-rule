import type { ReactNode } from "react";
import type { AccordionSizeValue } from "../../../../lib/propNormalization";

export interface AccordionProps {
  title: string;
  subhead?: string;
  children?: ReactNode;
  size?: AccordionSizeValue;
  defaultOpen?: boolean;
  /** Set a size from a breakpoint up with `lg:accordion-m` or `xl:accordion-l`. */
  className?: string;
}

export interface AccordionViewProps {
  title: string;
  subhead?: string;
  children?: ReactNode;
  size: AccordionSizeValue;
  isOpen: boolean;
  panelId: string;
  buttonId: string;
  onToggle: () => void;
  className: string;
}
