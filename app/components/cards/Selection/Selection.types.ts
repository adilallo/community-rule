import type { SelectionOrientationValue } from "../../../../lib/propNormalization";

export interface SelectionProps {
  label: string;
  /** Figma: Has Support Text. One sentence, shown in full. */
  supportText?: string;
  /** Figma: Has Recommended Tag. Selected replaces it with its own tag. */
  hasRecommendedTag?: boolean;
  selected?: boolean;
  disabled?: boolean;
  /** Figma: Orientation. Vertical is a deck tile, Horizontal a full-width row. */
  orientation?: SelectionOrientationValue;
  /** Horizontal only. Off in product until tooltip behavior ships. */
  hasHelpIcon?: boolean;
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
  orientation: SelectionOrientationValue;
  hasHelpIcon: boolean;
  statusLine: string;
  statusLineId: string;
  id: string | undefined;
  className: string;
  onClick: () => void;
  onKeyDown: (event: React.KeyboardEvent<HTMLDivElement>) => void;
}
