/**
 * Figma: "Sections / Related" (19060:16163)
 */

import { memo } from "react";
import { RelatedArticlesView } from "./RelatedArticles.view";
import type { RelatedArticlesProps } from "./RelatedArticles.types";

const RelatedArticlesContainer = memo<RelatedArticlesProps>(
  ({
    relatedPosts,
    currentPostSlug,
    palette = "default",
    heading = "Related Articles",
  }) => {
    const posts = relatedPosts.filter((post) => post.slug !== currentPostSlug);
    if (posts.length === 0) return null;

    return (
      <RelatedArticlesView posts={posts} palette={palette} heading={heading} />
    );
  },
);

RelatedArticlesContainer.displayName = "RelatedArticles";

export default RelatedArticlesContainer;
