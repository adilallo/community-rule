import type { Metadata } from "next";
import type { BlogPost } from "./content";
import { articleShareImages, routeMetadata } from "./siteMetadata";
import messages from "../messages/en/index";

/** Title, description and share picture of an article. */
export function articleMetadata({ slug, frontmatter }: BlogPost): Metadata {
  const { title, description, author, date } = frontmatter;
  const images = articleShareImages(slug, title);

  return routeMetadata(`/blog/${slug}`, {
    title,
    description,
    authors: [{ name: author }],
    openGraph: {
      title,
      description,
      type: "article",
      publishedTime: date,
      authors: [author],
      url: `/blog/${slug}`,
      siteName: messages.metadata.siteName,
      ...(images ? { images } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      creator: "@communityrule",
    },
  });
}
