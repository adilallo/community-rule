export interface FaqAccordionItem {
  title: string;
  answer: string;
  subhead?: string;
}

export interface FaqAccordionProps {
  title: string;
  items: FaqAccordionItem[];
  /** In-page target, such as the Learn FAQ. */
  id?: string;
  className?: string;
}

export interface FaqAccordionViewProps extends FaqAccordionProps {
  headingId: string;
}
