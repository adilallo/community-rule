"use client";

import Image from "next/image";
import { memo } from "react";
import ContentContainer from "../../content/ContentContainer";
import Rule from "../../cards/Rule";
import {
  getAssetPath,
  guideBannerLogoArrowPath,
} from "../../../../lib/assetUtils";
import type { ContentBannerViewProps } from "./ContentBanner.types";

/**
 * Figma: ContentBanner on content page template (22078:791901) — left column
 * title + description; logo mark (22078:806960) in right column.
 */
function ContentBannerGuideView({
  post,
  updatedLabel,
}: Pick<ContentBannerViewProps, "post" | "updatedLabel">) {
  const { title, description, author } = post.frontmatter;

  return (
    <section
      className="page-container relative overflow-clip pb-[var(--space-600)] pt-[var(--space-400)] md:pt-[var(--space-600)] lg:py-[var(--space-1000)] xl:py-[var(--space-2100)]"
      aria-labelledby="content-banner-title"
    >
      <div
        className="flex w-full flex-col items-start gap-[var(--space-600)] md:flex-row lg:items-center lg:gap-[var(--space-800)] xl:gap-[var(--space-1400)]"
        data-node-id="19189:9358"
      >
        <div
          className="flex w-full shrink-0 flex-col items-start justify-center gap-[var(--space-300)] md:max-w-[280px] md:gap-[18px] lg:max-w-[365px] lg:gap-[var(--space-600)] xl:max-w-[623px]"
          data-node-id="19189:9171"
        >
          <div className="flex w-full flex-col items-start gap-[var(--space-100)] text-left text-[var(--color-content-default-primary)]">
            <h1
              id="content-banner-title"
              className="w-full text-balance font-bricolage-grotesque text-xx-small-display sm2:text-x-small-display md:text-small-display lg:text-medium-display xl:text-x-large-display"
            >
              {title}
            </h1>
            {description ? (
              <p className="w-full text-x-small-paragraph sm2:text-small-paragraph lg:text-large-paragraph xl:text-x-large-paragraph">
                {description}
              </p>
            ) : null}
          </div>
          {updatedLabel ? (
            <div
              className="flex w-full flex-wrap items-end gap-[var(--space-200)] text-xx-small-paragraph text-[var(--color-content-default-secondary)] md:text-x-small-paragraph lg:text-small-paragraph xl:text-large-paragraph"
              data-name="Metadata Container"
            >
              <span>{author}</span>
              <span>{updatedLabel}</span>
            </div>
          ) : null}
        </div>

        <div
          className="flex w-full shrink-0 items-center justify-center md:flex-1 md:justify-end"
          data-node-id="22078:806960"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={getAssetPath(guideBannerLogoArrowPath())}
            alt=""
            aria-hidden
            className="h-[clamp(120px,20vw,171px)] w-[clamp(120px,20vw,172px)] max-w-none shrink-0 object-contain"
          />
        </div>
      </div>
    </section>
  );
}

/**
 * Figma: Content page Template (19003:23305) — ContentBanner article instances.
 * Horizontal thumbnail below md; Section SVG (1920×672) at md+.
 */
function ContentBannerArticleView({
  post,
  leadingImageSrc,
  leadingImageAlt,
  backgroundImageHorizontal,
  backgroundImageSection,
}: ContentBannerViewProps) {
  if (!backgroundImageHorizontal || !backgroundImageSection) {
    return null;
  }

  return (
    <div
      data-node-id="19189:9053"
      className="
        relative z-[1] w-full overflow-visible
        min-h-[275px]
        pt-[var(--space-400)]
        pb-[var(--space-1800)]
        sm2:min-h-[326px] sm2:pt-[var(--space-300)] sm2:pb-[var(--space-1200)]
        md:min-h-[252px] md:py-[var(--space-600)]
        lg:min-h-[358.4px] lg:py-[var(--space-1000)]
        xl:min-h-[504px] xl:py-[var(--space-2100)]
      "
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -bottom-[var(--space-600)] sm2:-bottom-[var(--space-800)] md:hidden"
        data-name="ContentBannerBackgroundHorizontal"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={backgroundImageHorizontal}
          alt=""
          className="absolute inset-0 size-full max-w-none object-cover object-bottom"
        />
      </div>

      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -bottom-[var(--space-800)] hidden md:block"
        data-name="ContentBannerBackgroundSection"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={backgroundImageSection}
          alt=""
          className="absolute inset-0 size-full max-w-none object-cover object-center"
        />
      </div>

      <div className="page-container relative z-10">
        <div
          data-node-id="19189:9010"
          className="
            max-w-[calc(100%-91px)]
            sm2:max-w-[calc(100%-131px)]
            md:max-w-[280px]
            lg:max-w-[365px]
            xl:max-w-[623px]
          "
        >
          <ContentContainer
            post={post}
            size="responsive"
            width="100%"
            leadingImageSrc={leadingImageSrc}
            leadingImageAlt={leadingImageAlt}
          />
        </div>
      </div>
    </div>
  );
}

/**
 * Figma: use case detail ContentBanner (22015:42621) — copy left, Rule preview right.
 */
function ContentBannerUseCaseView({
  post,
  rulePreview,
  contentTone = "inverse",
  leadingImageSrc,
  leadingImageAlt,
  ruleCardLinkAriaLabel,
}: Pick<
  ContentBannerViewProps,
  | "post"
  | "rulePreview"
  | "contentTone"
  | "leadingImageSrc"
  | "leadingImageAlt"
  | "ruleCardLinkAriaLabel"
>) {
  if (!rulePreview) {
    return null;
  }

  return (
    <section
      className="relative w-full overflow-clip"
      aria-labelledby="content-banner-title"
    >
      <div
        data-figma-node="22015:42621"
        className="page-container flex flex-col items-start gap-[var(--space-400)] pb-[var(--space-600)] pt-[var(--space-400)] md:flex-row md:gap-[var(--space-600)] md:pt-[var(--space-600)] lg:items-center lg:py-[var(--space-1000)]"
      >
        <div
          data-node-id="19189:9171"
          className="flex w-full max-w-[189px] shrink-0 flex-col md:max-w-[280px] lg:max-w-[368px] xl:max-w-[421px]"
        >
          <ContentContainer
            post={post}
            size="useCase"
            tone={contentTone}
            showLeadingImage={false}
            leadingImageSrc={leadingImageSrc}
            leadingImageAlt={leadingImageAlt}
          />
        </div>

        <div className="flex w-full min-w-0 md:flex-1">
          <Rule
            title={rulePreview.title}
            description={rulePreview.description}
            href={rulePreview.href}
            interactive={Boolean(rulePreview.href)}
            ariaLabel={ruleCardLinkAriaLabel ?? rulePreview.title}
            size="M"
            backgroundColor={rulePreview.backgroundColor}
            className={`lg:rule-l ${rulePreview.href ? "" : "pointer-events-none select-none"}`}
            icon={
              <Image
                src={getAssetPath(rulePreview.iconPath)}
                alt=""
                width={106}
                height={106}
                draggable={false}
                unoptimized={rulePreview.iconPath.endsWith(".svg")}
                className="size-full object-contain"
              />
            }
          />
        </div>
      </div>
    </section>
  );
}

function ContentBannerView(props: ContentBannerViewProps) {
  if (props.variant === "guide") {
    return <ContentBannerGuideView post={props.post} updatedLabel={props.updatedLabel} />;
  }

  if (props.variant === "useCase") {
    return <ContentBannerUseCaseView {...props} />;
  }

  return <ContentBannerArticleView {...props} />;
}

ContentBannerView.displayName = "ContentBannerView";

export default memo(ContentBannerView);
