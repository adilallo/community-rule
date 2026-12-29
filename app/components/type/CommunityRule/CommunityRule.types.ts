/** Labeled paragraph group (Figma “Text” stacks under Membership / Decision-making, etc.). */
export interface CommunityRuleLabeledBlock {
  label: string;
  /** With {@link imageUrl}, optional caption paragraphs only (not the uploaded file name). */
  body: string;
  /** Image URL (e.g. custom method upload). Rendered as `<img>` when set. */
  imageUrl?: string;
  /** Stands in for the picture in the PDF, Print and RULE.md. The page leaves it out. */
  imageName?: string;
  /** Non-image attachment URL. Rendered as a link when set and {@link imageUrl} is absent. */
  fileUrl?: string;
}

export interface CommunityRuleEntry {
  title: string;
  /** Plain text; split on blank lines into paragraphs when rendering. */
  body: string;
  /**
   * Figma-style label + body stacks (facet sections, wizard fields). Shown
   * after {@link body} when both are present.
   */
  blocks?: CommunityRuleLabeledBlock[];
}

export interface CommunityRuleSection {
  categoryName: string;
  entries: CommunityRuleEntry[];
}

export interface CommunityRuleProps {
  sections: CommunityRuleSection[];
  className?: string;
  /**
   * Each section name opens a menu of all of them, and the one being read stays
   * in a bar at the top. For one Rule on a page: the ids are fixed.
   * @default false
   */
  hasSectionMenu?: boolean;
}
