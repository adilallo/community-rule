import type { BlogPostFrontmatter } from "../../../../lib/validation";

export type ZineCardData = NonNullable<BlogPostFrontmatter["card"]>;

export interface ZineCardProps {
  title: string;
  description: string;
  /** ISO date, shown in full. */
  date: string;
  card: ZineCardData;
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
  color: string;
  lightWords: boolean;
  href: string;
  verticalFrom: "md" | "lg";
  className: string;
}
