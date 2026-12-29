import messages from "../messages/en/index";
import type { BlogPost } from "./content";

const { articleTitles, articleSummaries } = messages.pages.learn as {
  articleTitles: Record<string, string>;
  articleSummaries: Record<string, string>;
};

/** The article with the title and line that Learn gives it on its card. */
export function withLearnWords(post: BlogPost): BlogPost {
  const { title, description } = post.frontmatter;
  return {
    ...post,
    frontmatter: {
      ...post.frontmatter,
      title: articleTitles[post.slug] ?? title,
      description: articleSummaries[post.slug] ?? description,
    },
  };
}
