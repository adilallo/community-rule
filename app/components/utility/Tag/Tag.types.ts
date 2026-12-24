export type TagVariant = "recommended" | "selected" | "outline";

export interface TagProps {
  /**
   * Figma: Type. Recommended is yellow, Selected is white on #303030, Outline
   * is black on a light card. `[--tag-label:…]` recolors Selected's words.
   */
  variant: TagVariant;
  /** Tag text. Defaults to "RECOMMENDED" or "SELECTED"; Outline has no default. */
  children?: React.ReactNode;
  className?: string;
}

export interface TagViewProps {
  variant: TagVariant;
  children: React.ReactNode;
  className: string;
}
