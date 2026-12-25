import ContentThumbnailTemplate from "../../content/ContentThumbnailTemplate";
import type { RelatedArticlesViewProps } from "./RelatedArticles.types";

export function RelatedArticlesView({
  posts,
  palette,
  heading,
}: RelatedArticlesViewProps) {
  return (
    <section
      className="page-container section-space heading-gap flex flex-col"
      data-testid="related-articles"
      data-figma-node="19060:16163"
    >
      <h2
        className={`text-center font-bricolage-grotesque text-medium-heading md:text-large-heading lg:text-xx-large-heading ${
          palette === "inverse"
            ? "text-[var(--color-content-invert-primary)]"
            : "text-[var(--color-content-default-primary)]"
        }`}
      >
        {heading}
      </h2>
      <ul className="page-cols gap-y-[var(--space-400)] md:gap-y-[var(--space-600)]">
        {posts.map((post) => (
          <li
            key={post.slug}
            className="col-span-4 flex md:max-lg:last:odd:col-start-3"
            data-testid={`related-${post.slug}`}
          >
            <ContentThumbnailTemplate
              post={post}
              variant="responsive"
              verticalFrom="lg"
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
