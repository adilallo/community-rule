export interface TripleTextBlockColumn {
  title: string;
  description: string;
  /** Optional second paragraph under `description`. */
  descriptionSecondary?: string;
}

export interface TripleTextBlockProps {
  /** Section heading above the columns. */
  title?: string;
  columns: TripleTextBlockColumn[];
  ctaText?: string;
  ctaHref?: string;
  className?: string;
}

export interface TripleTextBlockViewProps extends TripleTextBlockProps {
  headingId: string;
}
