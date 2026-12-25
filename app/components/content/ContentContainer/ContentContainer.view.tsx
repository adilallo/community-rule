import { memo } from "react";
import type { ContentContainerViewProps } from "./ContentContainer.types";

function ContentContainerView({
  post,
  width,
  size,
  iconImage,
  iconAlt,
  showLeadingImage,
  showByline,
  containerClasses,
  contentGapClasses,
  textGapClasses,
  titleClasses,
  descriptionClasses,
  authorClasses,
  dateClasses,
  formattedDate,
  badge,
  titleTag: TitleTag,
  titleId,
}: ContentContainerViewProps) {
  return (
    <div className={containerClasses} style={size === "xs" ? {} : { width }}>
      {/* Content Container - gap between icon and text */}
      <div className={contentGapClasses}>
        {showLeadingImage ? (
          <div className="flex h-[30px] items-center gap-[var(--space-100)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={iconImage}
              alt={iconAlt}
              className="h-[30px] w-[60px] shrink-0 object-contain"
            />
            {badge ? (
              <span className="whitespace-nowrap rounded-full bg-[var(--color-gray-1000)] px-[var(--space-200)] py-[3px] text-x-small-paragraph text-[var(--color-gray-000)]">
                {badge}
              </span>
            ) : null}
          </div>
        ) : null}

        {/* Text Container */}
        <div className={textGapClasses}>
          {/* Title */}
          <TitleTag id={titleId} className={titleClasses}>
            {post.frontmatter.title}
          </TitleTag>

          {/* Description */}
          <p className={descriptionClasses}>{post.frontmatter.description}</p>
        </div>
      </div>

      {showByline ? (
        <div className="flex min-w-0 flex-wrap items-end gap-x-[var(--space-200)]">
          <span className={authorClasses}>{post.frontmatter.author}</span>
          <span className={dateClasses}>{formattedDate}</span>
        </div>
      ) : null}
    </div>
  );
}

ContentContainerView.displayName = "ContentContainerView";

export default memo(ContentContainerView);
