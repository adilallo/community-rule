import { memo } from "react";
import Link from "next/link";
import ContentContainer from "../ContentContainer";
import type { ContentThumbnailTemplateViewProps } from "./ContentThumbnailTemplate.types";

// On phones the cards run edge to edge, 2px apart, so the ring is drawn inside.
const LINK_CLASS =
  "group relative block outline-none md:focus-visible:shadow-[var(--shadow-focus-default)] max-md:focus-visible:after:absolute max-md:focus-visible:after:inset-0 max-md:focus-visible:after:z-30 max-md:focus-visible:after:shadow-[inset_0_0_0_2px_var(--color-gray-000),inset_0_0_0_4px_var(--color-gray-900)]";

const RESPONSIVE = {
  md: {
    media: "(min-width: 640px)",
    card: "md:aspect-[260/390]",
    text: "md:left-[6.923%] md:top-[4.615%] md:max-h-[60%] md:w-[66%]",
  },
  lg: {
    media: "(min-width: 1024px)",
    card: "lg:aspect-[260/390]",
    text: "lg:left-[6.923%] lg:top-[4.615%] lg:max-h-[60%] lg:w-[66%]",
  },
} as const;

function ContentThumbnailTemplateView({
  post,
  className,
  variant,
  verticalFrom,
  sizing,
  backgroundImage,
  backgroundImageWide,
  href,
  showByline,
  showLeadingImage,
  dateLabel,
  badge,
  leadingImageAlt,
  leadingImageSrc,
}: ContentThumbnailTemplateViewProps) {
  if (variant === "responsive") {
    const wide = RESPONSIVE[verticalFrom];
    return (
      <Link href={href} className={`${LINK_CLASS} w-full ${className}`}>
        <div
          className={`relative aspect-[320/225.5] min-h-[240px] w-full overflow-hidden ${wide.card}`}
        >
          <div className="absolute inset-0 z-0">
            <picture>
              {backgroundImageWide ? (
                <source media={wide.media} srcSet={backgroundImageWide} />
              ) : null}
              <img
                src={backgroundImage}
                alt=""
                className="pointer-events-none size-full object-cover"
              />
            </picture>
          </div>
          <div
            className={`absolute left-[4.375%] top-[6.099%] z-20 w-[max(71.875%,230px)] max-h-[72%] overflow-hidden ${wide.text}`}
          >
            <ContentContainer
              post={post}
              size="xs"
              showByline={showByline}
              showLeadingImage={showLeadingImage}
              dateLabel={dateLabel}
              badge={badge}
              leadingImageAlt={leadingImageAlt}
              leadingImageSrc={leadingImageSrc}
            />
          </div>
        </div>
      </Link>
    );
  }

  if (variant === "vertical") {
    if (sizing === "fixed") {
      return (
        <Link href={href} className={`${LINK_CLASS} ${className}`}>
          <div className="relative h-[390px] w-[260px] overflow-hidden">
            <div className="absolute inset-0 z-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={backgroundImage}
                alt=""
                className="pointer-events-none size-full object-cover"
              />
            </div>
            <div className="absolute left-[18px] top-[18px] z-20 w-[200px]">
              <ContentContainer
                post={post}
                width="200px"
                size="xs"
                showByline={showByline}
                showLeadingImage={showLeadingImage}
                dateLabel={dateLabel}
                badge={badge}
                leadingImageAlt={leadingImageAlt}
                leadingImageSrc={leadingImageSrc}
              />
            </div>
          </div>
        </Link>
      );
    }

    return (
      <Link href={href} className={`${LINK_CLASS} w-full ${className}`}>
        <div className="relative aspect-[260/390] w-full overflow-hidden">
          <div className="absolute inset-0 z-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={backgroundImage}
              alt=""
              className="pointer-events-none size-full object-cover"
            />
          </div>
          <div className="absolute left-[6.923%] top-[4.615%] z-20 w-[76.923%] max-h-[48%] overflow-hidden">
            <ContentContainer
              post={post}
              size="xs"
              showByline={showByline}
              showLeadingImage={showLeadingImage}
              dateLabel={dateLabel}
              badge={badge}
              leadingImageAlt={leadingImageAlt}
                leadingImageSrc={leadingImageSrc}
            />
          </div>
        </div>
      </Link>
    );
  }

  if (sizing === "fixed") {
    return (
      <Link href={href} className={`${LINK_CLASS} ${className}`}>
        <div className="relative h-[225.5px] w-[320px] overflow-hidden">
          <div className="absolute inset-0 z-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={backgroundImage}
              alt=""
              className="pointer-events-none size-full object-cover"
            />
          </div>
          <div className="absolute left-[14px] top-[13.75px] z-20 w-[230px]">
            <ContentContainer
              post={post}
              width="230px"
              size="xs"
              showByline={showByline}
              showLeadingImage={showLeadingImage}
              dateLabel={dateLabel}
              badge={badge}
              leadingImageAlt={leadingImageAlt}
                leadingImageSrc={leadingImageSrc}
            />
          </div>
        </div>
      </Link>
    );
  }

  return (
    <Link href={href} className={`${LINK_CLASS} w-full ${className}`}>
      <div className="relative aspect-[320/225.5] w-full overflow-hidden">
        <div className="absolute inset-0 z-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={backgroundImage}
            alt=""
            className="pointer-events-none size-full object-cover"
          />
        </div>
        <div className="absolute left-[4.375%] top-[6.099%] z-20 w-[71.875%] max-h-[48%] overflow-hidden">
          <ContentContainer
            post={post}
            size="xs"
            showByline={showByline}
            showLeadingImage={showLeadingImage}
            dateLabel={dateLabel}
            badge={badge}
            leadingImageAlt={leadingImageAlt}
                leadingImageSrc={leadingImageSrc}
          />
        </div>
      </div>
    </Link>
  );
}

ContentThumbnailTemplateView.displayName = "ContentThumbnailTemplateView";

export default memo(ContentThumbnailTemplateView);
