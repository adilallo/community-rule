import type { ReactNode } from "react";
import type { HeaderLockupSizeValue } from "../../../../lib/propNormalization";

export interface CardStackItem {
  id: string;
  label: string;
  supportText?: string;
  recommended?: boolean;
  /** Compact-seven why line; See all keeps `supportText`. */
  compactSupportText?: string;
  /** One alternative per job, shown under the compact card. */
  alternative?: { id: string; label: string };
}

export interface CardStackProps {
  cards: CardStackItem[];
  selectedId?: string | null;
  selectedIds?: string[];
  onCardSelect?: (id: string) => void;
  expanded?: boolean;
  onToggleExpand?: () => void;
  hasMore?: boolean;
  toggleLabel?: string;
  showLessLabel?: string;
  title?: string;
  description?: ReactNode;
  /**
   * `default` is a deck on the page grid: three across from 1024, two from 640
   * and one on phones; See all is two across. `singleStack` is one column of
   * full-width rows that scrolls beside its heading.
   */
  layout?: "default" | "singleStack";
  /**
   * Max recommended cards in compact (non-expanded) mode. Default 7.
   */
  compactRecommendedLimit?: number;
  /** Line above the compact seven, in place of a tag on every card. */
  deckLine?: string;
  /** See-all search field placeholder. */
  searchPlaceholder?: string;
  /** Prefix for the compact alternative row. */
  alternativePrefix?: string;
  onAlternativeSelect?: (id: string) => void;
  /**
   * Optional explicit list of card ids to render in the compact slot, in
   * order. When provided, this overrides the default
   * `cards.filter(c => c.recommended)` selection — the `recommended` flag
   * then only controls the visual "Recommended" badge. Used by the
   * create-flow card-deck steps so facet scores can pick the compact set
   * (and badge only the truly matched subset). Cards whose ids are not in
   * `cards` are silently dropped.
   */
  compactCardIds?: string[];
  /** Optional title/description lockup size (create-flow passes `md`-matched `L`/`M`). Defaults to `L`. */
  headerLockupSize?: HeaderLockupSizeValue;
  className?: string;
  /** Optional “Add” entry (e.g. custom method card wizard). */
  showAddCard?: boolean;
  addCardLabel?: string;
  addCardAriaLabel?: string;
  onAddCard?: () => void;
}

export interface CardStackViewProps {
  cards: CardStackItem[];
  selectedIds: string[];
  onCardSelect: (id: string) => void;
  expanded: boolean;
  onToggleExpand: () => void;
  hasMore: boolean;
  toggleLabel: string;
  showLessLabel: string;
  title: string;
  description: ReactNode;
  layout: "default" | "singleStack";
  compactRecommendedLimit: number;
  compactCardIds: string[] | undefined;
  headerLockupSize: HeaderLockupSizeValue | undefined;
  className: string;
  showAddCard: boolean;
  addCardLabel: string;
  addCardAriaLabel: string;
  onAddCard?: () => void;
  deckLine: string;
  searchPlaceholder: string;
  searchQuery: string;
  onSearchQueryChange: (value: string) => void;
  alternativePrefix: string;
  onAlternativeSelect?: (id: string) => void;
}
