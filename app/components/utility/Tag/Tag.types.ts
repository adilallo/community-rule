export type TagVariant = "recommended" | "selected";

export interface TagProps {
  /**
   * Figma: Type. Recommended is yellow, Selected is white on #303030.
   * `[--tag-label:…]` recolors Selected's words.
   */
  variant: TagVariant;
  /** Tag text. Defaults to "RECOMMENDED" or "SELECTED". */
  children?: React.ReactNode;
  className?: string;
}

export interface TagViewProps {
  variant: TagVariant;
  children: React.ReactNode;
  className: string;
}
