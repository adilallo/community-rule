import type { RefObject } from "react";
import type { SectionMenuItem } from "../SectionMenu";

export const SECTION_BAR_ALIGN_OPTIONS = ["page", "measure", "rule"] as const;
type SectionBarAlignValue = (typeof SECTION_BAR_ALIGN_OPTIONS)[number];

export const SECTION_BAR_PALETTE_OPTIONS = ["default", "inverse"] as const;
type SectionBarPaletteValue = (typeof SECTION_BAR_PALETTE_OPTIONS)[number];

export interface SectionBarProps {
  /** In page order. The bar shows once the first heading has scrolled past it. */
  sections: readonly SectionMenuItem[];
  /**
   * What the name lines up with: the page margin, the text column, or the text
   * of a Rule.
   * @default "page"
   */
  align?: SectionBarAlignValue;
  /**
   * Default is the black page. Inverse is a light one that sets
   * `--section-surface`.
   * @default "default"
   */
  palette?: SectionBarPaletteValue;
}

export interface SectionBarViewProps extends Required<SectionBarProps> {
  navLabel: string;
  /** Null while the first heading is still in view. */
  currentId: string | null;
  boxRef: RefObject<HTMLDivElement>;
}
