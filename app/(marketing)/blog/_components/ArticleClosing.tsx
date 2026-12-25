import dynamic from "next/dynamic";
import AskOrganizer from "../../../components/sections/AskOrganizer";
import { getRelatedBlogPosts, type BlogPost } from "../../../../lib/content";
import messages from "../../../../messages/en/index";

// Below the fold, so its code loads on its own.
const RelatedArticles = dynamic(
  () => import("../../../components/sections/RelatedArticles"),
  {
    loading: () => <section className="section-space min-h-[400px]" />,
    ssr: true,
  },
);

const { title, subtitle, buttonText } = messages.pages.learn.askOrganizer;

/** Related articles and Ask an organizer, which end every article. */
export default function ArticleClosing({
  post,
  palette = "inverse",
}: {
  post: BlogPost;
  palette?: "default" | "inverse";
}) {
  return (
    <>
      <RelatedArticles
        relatedPosts={getRelatedBlogPosts(
          post.slug,
          post.frontmatter.related,
          3,
        )}
        currentPostSlug={post.slug}
        palette={palette}
      />
      <AskOrganizer
        title={title}
        subtitle={subtitle}
        buttonText={buttonText}
        palette={palette}
      />
    </>
  );
}
