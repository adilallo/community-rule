import messages from "../../../../messages/en/index";
import { getBlogPostBySlug } from "../../../../lib/content";
import { withLearnWords } from "../../../../lib/learnArticles";
import { zineSlug } from "../../../../lib/zines";
import ContentThumbnailTemplate from "../../../components/content/ContentThumbnailTemplate";

const { zine } = messages.pages.press;

/** Figma: "Section / Zine" (26389:137007). */
export default function PressZine() {
  const post = getBlogPostBySlug(zineSlug("structure-before-crisis"));

  return (
    <section
      id="press-zine"
      aria-labelledby="press-zine-title"
      className="page-container grid scroll-mt-28 gap-[var(--space-600)] py-[var(--space-1200)] md:grid-cols-[minmax(272px,1fr)_minmax(0,368px)] md:items-center md:gap-[var(--space-800)] md:py-[var(--space-1800)] lg:py-[var(--space-2400)]"
    >
      <div className="flex flex-col gap-[var(--space-400)]">
        <h2
          id="press-zine-title"
          className="section-title text-[var(--color-content-default-primary)]"
        >
          {zine.title}
        </h2>
        <p className="body-text text-[var(--color-content-default-secondary)]">
          {zine.body}
        </p>
      </div>
      {post ? (
        <ContentThumbnailTemplate
          post={withLearnWords(post)}
          variant="responsive"
          showByline={false}
          leadingImageAlt=""
        />
      ) : null}
    </section>
  );
}
