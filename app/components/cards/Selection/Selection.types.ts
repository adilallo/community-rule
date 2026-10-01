import type {
  SelectionOrientationValue,
  SelectionSizeValue,
} from "../../../../lib/propNormalization";

export type { SelectionOrientationValue, SelectionSizeValue };

export interface SelectionProps {
  label: string;
  supportText?: string;
  recommended?: boolean;
  selected?: boolean;
  /**
   * Size of the selectable option:
   * - `s` — chip (label only)
   * - `m` — compact tile (label + support text stacked)
   * - `l` — full-width row (label + support text, tag at the end)
   *
   * When omitted, `orientation` maps `horizontal` → `m` and `vertical` → `l`.
   */
  size?: SelectionSizeValue;
  /**
   * Legacy layout flag. Prefer `size`. `horizontal` is size `m`; `vertical` is size `l`.
   */
  orientation?: SelectionOrientationValue;
  /** Off in product until tooltip behavior ships. */
  showInfoIcon?: boolean;
  /** Optional id for the root (e.g. `data-card-id` for focus after modal close). */
  id?: string;
  className?: string;
  onClick?: () => void;
}

export interface SelectionViewProps {
  label: string;
  supportText: string;
  recommended: boolean;
  selected: boolean;
  size: SelectionSizeValue;
  showInfoIcon: boolean;
  id: string | undefined;
  className: string;
  onClick: () => void;
  onKeyDown: (event: React.KeyboardEvent<HTMLDivElement>) => void;
}
