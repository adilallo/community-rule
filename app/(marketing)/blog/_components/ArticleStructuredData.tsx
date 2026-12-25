import type { BlogPost } from "../../../../lib/content";
import { absoluteSiteUrl } from "../../../../lib/siteMetadata";

/** Article and breadcrumb records for search engines. */
export default function ArticleStructuredData({
  post,
  origin,
}: {
  post: BlogPost;
  origin: string;
}) {
  const url = absoluteSiteUrl(`/blog/${post.slug}`, origin);

  const article = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.frontmatter.title,
    description: post.frontmatter.description,
    author: {
      "@type": "Organization",
      name: post.frontmatter.author,
    },
    publisher: {
      "@type": "Organization",
      name: "CommunityRule",
      url: absoluteSiteUrl("/", origin),
      logo: {
        "@type": "ImageObject",
        url: absoluteSiteUrl("/assets/logos/community-rule.svg", origin),
      },
    },
    datePublished: post.frontmatter.date,
    dateModified: post.frontmatter.date,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    url,
    articleSection: "Community Building",
    keywords: ["community", "governance", "decision making", "collaboration"],
  };

  const breadcrumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: absoluteSiteUrl("/", origin),
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Blog",
        item: absoluteSiteUrl("/blog", origin),
      },
      {
        "@type": "ListItem",
        position: 3,
        name: post.frontmatter.title,
        item: url,
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(article) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs) }}
      />
    </>
  );
}
