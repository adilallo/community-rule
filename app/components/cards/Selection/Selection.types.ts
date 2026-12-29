export interface SelectionProps {
  label: string;
  /** Figma: Has Support Text. One sentence, shown in full. */
  supportText?: string;
  /** Figma: Has Recommended Tag. Selected replaces it with its own tag. */
  hasRecommendedTag?: boolean;
  selected?: boolean;
  disabled?: boolean;
  /** Figma: Has Status Line, "Status line". Read out after the card's name. */
  statusLine?: string;
  /** Becomes `data-card-id`, used to return focus after a dialog closes. */
  id?: string;
  className?: string;
  onClick?: () => void;
}

export interface SelectionViewProps {
  label: string;
  supportText: string;
  hasRecommendedTag: boolean;
  selected: boolean;
  disabled: boolean;
  statusLine: string;
  statusLineId: string;
  tagId: string;
  /** The parts of the card that fade in, by prop name. */
  newOnCard: readonly string[];
  id: string | undefined;
  className: string;
  onClick: () => void;
  onKeyDown: (event: React.KeyboardEvent<HTMLDivElement>) => void;
}
