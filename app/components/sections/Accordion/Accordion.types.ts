import type { ReactNode } from "react";

export interface FaqAccordionItem {
  title: string;
  answer: ReactNode;
  subhead?: string;
}

export interface FaqAccordionProps {
  title: string;
  lead?: string;
  items: FaqAccordionItem[];
  /** `centered` is the Learn FAQ; `split` puts the heading beside the rows from 1024. */
  layout?: "centered" | "split";
  /** `false` starts with every row closed. */
  firstOpen?: boolean;
  /** In-page target, such as the Learn FAQ. It sits on the heading, which takes focus. */
  id?: string;
  className?: string;
}

export interface FaqAccordionViewProps extends FaqAccordionProps {
  headingId: string;
}
