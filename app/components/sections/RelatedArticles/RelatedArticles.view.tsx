import ContentThumbnailTemplate from "../../content/ContentThumbnailTemplate";
import type { RelatedArticlesViewProps } from "./RelatedArticles.types";

export function RelatedArticlesView({
  filteredPosts,
  slugOrder,
  isMobile,
  manualScroll,
  transformStyle,
  getProgressStyle,
  onMouseDown,
  variant = "default",
  headingSurface = "onDark",
  heading = "Related Articles",
  useCasesHeadingLines,
}: RelatedArticlesViewProps) {
  if (filteredPosts.length === 0) {
    return null;
  }

  const isUseCases = variant === "useCases";

  return (
    <section
      className={
        isUseCases
          ? "px-[var(--space-500)] py-[var(--space-800)] md:px-[var(--space-600)] md:py-[var(--space-1200)] lg:px-[var(--space-3000)] lg:py-[var(--space-1800)]"
          : "py-[var(--space-800)] lg:py-[var(--space-1800)]"
      }
      data-testid="related-articles"
      {...(isUseCases ? { "data-figma-node": "20711-14231" } : {})}
    >
      <div
        className={
          isUseCases
            ? "mx-auto flex w-full max-w-[1440px] flex-col items-center gap-[var(--space-600)] md:gap-[var(--space-800)]"
            : "flex flex-col gap-[var(--space-800)] lg:gap-[51px]"
        }
      >
        {isUseCases && useCasesHeadingLines?.length ? (
          <h2 className="mx-auto w-full min-w-0 max-w-[693px] text-center font-bricolage-grotesque text-medium-heading text-[var(--color-content-default-primary)] md:text-large-heading lg:text-xx-large-heading">
            {/* Baseline 22112-872308: stacked lines; md+ single line; lg 20711-14231: 40/52, max 693px */}
            <span className="flex flex-col md:hidden">
              {useCasesHeadingLines.map((line, index) => (
                <span key={`${index}-${line}`} className="block">
                  {line}
                </span>
              ))}
            </span>
            <span className="hidden md:block">
              {useCasesHeadingLines.join(" ")}
            </span>
          </h2>
        ) : (
          <h2
            className={`text-center font-medium text-[32px] leading-[110%] lg:text-medium-display ${
              headingSurface === "onLight"
                ? "text-[var(--color-content-default-primary)]"
                : "text-[var(--color-content-invert-primary)]"
            }`}
          >
            {heading}
          </h2>
        )}

        {/* Horizontal Articles Row - Carousel on mobile, scrollable slider on desktop */}
        <div
          className={
            isUseCases
              ? "flex w-full max-w-[1440px] justify-center overflow-hidden"
              : "flex justify-center overflow-hidden"
          }
        >
          <div
            className={`flex gap-0 transition-transform duration-500 ease-in-out ${
              isUseCases
                ? "lg:gap-[var(--space-300)] lg:pl-[var(--space-600)]"
                : ""
            } ${
              manualScroll
                ? "overflow-x-auto scrollbar-hide cursor-grab active:cursor-grabbing"
                : ""
            }`}
            data-testid="related-articles-track"
            style={transformStyle}
            onMouseDown={manualScroll ? onMouseDown : undefined}
          >
            {filteredPosts.map((relatedPost) => (
              <div
                key={relatedPost.slug}
                className="flex flex-shrink-0 flex-col items-center"
                data-testid={`related-${relatedPost.slug}`}
              >
                <ContentThumbnailTemplate
                  post={relatedPost}
                  variant="vertical"
                  sizing="fixed"
                  slugOrder={slugOrder}
                />
              </div>
            ))}
          </div>
        </div>

        {isMobile && !isUseCases && (
          <div className="flex justify-center gap-[var(--space-200)] px-[var(--space-1800)]">
            {filteredPosts.map((relatedPost, index) => (
              <div
                key={relatedPost.slug}
                className="max-w-[var(--space-1400)] w-full h-[var(--space-100)] bg-gray-200 rounded-full overflow-hidden"
              >
                <div
                  className="h-full bg-[var(--color-gray-600)] rounded-full transition-all duration-75 ease-linear"
                  style={getProgressStyle(index)}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
