import { notFound } from "next/navigation";
import type { Metadata } from "next";
import type { CSSProperties } from "react";
import type { BlogPost } from "../../../../lib/content";
import {
  getBlogPostBySlug,
  getAllBlogPosts as getAllPosts,
} from "../../../../lib/content";
import { logger } from "../../../../lib/logger";
import { articleMetadata } from "../../../../lib/articleMetadata";
import { getRequestSiteOrigin } from "../../../../lib/requestSiteOrigin";
import { routeMetadata } from "../../../../lib/siteMetadata";
import { isZineSlug } from "../../../../lib/zines";
import messages from "../../../../messages/en/index";
import ContentBanner from "../../../components/sections/ContentBanner";
import ContentTemplateDecorativeShapes from "../../_components/ContentTemplateDecorativeShapes";
import ArticleClosing from "../_components/ArticleClosing";
import ArticleStructuredData from "../_components/ArticleStructuredData";
import WriteItDown from "../_components/WriteItDown";
import "../blog.css";

interface PageProps {
  params: Promise<{ slug: string }>;
}

/**
 * Every article but the zines, which have pages of their own beside this one.
 */
export async function generateStaticParams() {
  try {
    const posts = getAllPosts().filter(({ slug }) => !isZineSlug(slug));
    return posts.map((post) => ({
      slug: post.slug,
    }));
  } catch (error) {
    logger.error("Error generating static params:", error);
    return [];
  }
}

/**
 * Generate metadata for each blog post
 */
export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  try {
    const { slug } = await params;
    const post = getBlogPostBySlug(slug);

    if (!post) {
      return routeMetadata(`/blog/${slug}`, {
        title: messages.metadata.blog.notFoundTitle,
        description: messages.metadata.blog.fallbackDescription,
      });
    }

    return articleMetadata(post);
  } catch (error) {
    logger.error("Error generating metadata:", error);
    return {
      title: messages.metadata.blog.fallbackTitle,
      description: messages.metadata.blog.fallbackDescription,
    };
  }
}

/**
 * Dynamic blog post page
 */
export default async function BlogPostPage({ params }: PageProps) {
  // Get the blog post data
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);

  // If post doesn't exist, show 404
  if (!post) {
    notFound();
  }

  // Get article-specific background color from frontmatter
  const getBackgroundColor = (post: BlogPost): string => {
    if (post.frontmatter?.background?.color) {
      return post.frontmatter.background.color;
    }
    return "#1F2937"; // Default fallback (dark gray)
  };

  const backgroundColor = getBackgroundColor(post);

  return (
    <>
      <ArticleStructuredData
        post={post}
        origin={await getRequestSiteOrigin()}
      />

      <div
        className="section-tint relative min-h-screen overflow-x-clip"
        style={{ "--section-surface": backgroundColor } as CSSProperties}
      >
        <ContentBanner post={post} />

        <div className="relative w-full overflow-x-clip">
          <ContentTemplateDecorativeShapes slug={post.slug} />

          <article
            data-node-id="19031:10426"
            className="page-container relative z-10 pb-[var(--space-600)] pt-[var(--space-600)] md:pb-[var(--space-800)] md:pt-[var(--space-1200)]"
          >
            <div className="post-body page-measure text-medium-paragraph text-[var(--color-content-invert-primary)] md:text-large-paragraph lg:text-x-large-paragraph xl:text-xx-large-paragraph">
              <div dangerouslySetInnerHTML={{ __html: post.htmlContent }} />
            </div>
          </article>

          <WriteItDown />
        </div>

        <ArticleClosing post={post} />
      </div>
    </>
  );
}
