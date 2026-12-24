import type { BlogPost } from "../../../../lib/content";
import type { RelatedArticlesPaletteValue } from "../../../../lib/propNormalization";

export interface RelatedArticlesProps {
  relatedPosts: BlogPost[];
  currentPostSlug: string;
  /** `inverse` has the dark heading for light and tinted pages. */
  palette?: RelatedArticlesPaletteValue;
  /** Overrides the default “Related Articles” heading. */
  heading?: string;
}

export interface RelatedArticlesViewProps {
  posts: BlogPost[];
  palette: RelatedArticlesPaletteValue;
  heading: string;
}
