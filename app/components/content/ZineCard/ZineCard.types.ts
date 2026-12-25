import type { BlogPostFrontmatter } from "../../../../lib/validation";

export type ZineCardData = NonNullable<BlogPostFrontmatter["card"]>;

export interface ZineCardProps {
  title: string;
  description: string;
  /** ISO date, shown in full. */
  date: string;
  card: Omit<ZineCardData, "minutes"> & { minutes?: number };
  /**
   * The cover shows the title and nothing else to describe, so above the words
   * it is the card's heading, with the title as its alt text.
   */
  coverIsTitle?: boolean;
  href: string;
  /** Where the cover moves from beside the words to above them. */
  verticalFrom?: "md" | "lg";
  className?: string;
}

export interface ZineCardViewProps {
  title: string;
  description: string;
  dateLine: string;
  coverSrc: string;
  coverAlt: string;
  coverIsTitle: boolean;
  color: string;
  lightWords: boolean;
  href: string;
  verticalFrom: "md" | "lg";
  className: string;
}
