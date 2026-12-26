"use client";

import Image from "next/image";
import { memo } from "react";
import ContentContainer from "../../content/ContentContainer";
import Rule from "../../cards/Rule";
import { getAssetPath } from "../../../../lib/assetUtils";
import type { ContentBannerViewProps } from "./ContentBanner.types";

/**
 * Figma: "Section / Content Banner" on the Content page Template (24556:25034).
 * On phones the art is a block under the text, cropped to its drawn half.
 */
function ContentBannerGuideView({
  post,
  artSrc,
  updatedLabel,
}: Pick<ContentBannerViewProps, "post" | "artSrc" | "updatedLabel">) {
  const { title, description } = post.frontmatter;

  return (
    <section
      className="relative flex flex-col overflow-clip text-[var(--color-content-invert-brand-navy)] md:block md:min-h-[252px] lg:min-h-[296px] xl:min-h-[404px]"
      aria-labelledby="content-banner-title"
      data-node-id="19189:9358"
    >
      {artSrc ? (
        <div
          aria-hidden
          className="pointer-events-none relative order-last aspect-[320/226] max-h-[300px] w-full md:absolute md:inset-0 md:aspect-auto md:max-h-none"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={artSrc}
            alt=""
            className="absolute inset-0 size-full max-w-none object-cover object-right md:object-center"
          />
        </div>
      ) : null}
      <div className="page-container relative min-h-[180px] py-[var(--space-400)] md:min-h-0 md:py-[var(--space-600)] lg:py-[var(--space-1000)] xl:py-[var(--space-2100)]">
        <div className="flex max-w-[calc(100%-91px)] flex-col gap-[var(--space-300)] md:max-w-[280px] md:gap-[18px] lg:max-w-[365px] lg:gap-[var(--space-600)] xl:max-w-[623px]">
          <div className="flex flex-col gap-[var(--space-100)] md:gap-[var(--space-050)] lg:gap-[var(--space-100)]">
            <h1
              id="content-banner-title"
              className="text-balance font-bricolage-grotesque text-xx-small-display md:text-small-display lg:text-medium-display xl:text-x-large-display"
            >
              {title}
            </h1>
            {description ? (
              <p className="text-x-small-paragraph md:text-small-paragraph lg:text-large-paragraph xl:text-x-large-paragraph">
                {description}
              </p>
            ) : null}
          </div>
          {updatedLabel ? (
            <p className="text-xx-small-paragraph md:text-x-small-paragraph lg:text-small-paragraph xl:text-large-paragraph">
              {updatedLabel}
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
}

/**
 * Figma: "Section / Content Banner" (19189:9052). On phones the art is a block
 * under the text. From 440 the wide art is the background. The column is narrower
 * than drawn at 440 and from 1440, or the longest titles run over the art.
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
      className="relative z-[1] flex w-full flex-col overflow-clip sm2:block"
    >
      <div
        aria-hidden
        className="pointer-events-none relative order-last aspect-[320/226] w-full sm2:hidden"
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
        className="pointer-events-none absolute inset-0 hidden sm2:block"
        data-name="ContentBannerBackgroundSection"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={backgroundImageSection}
          alt=""
          className="absolute inset-0 size-full max-w-none object-cover object-left md:object-center"
        />
      </div>

      <div className="page-container relative z-10 pt-[var(--space-400)] sm2:pt-[var(--space-300)] sm2:pb-[var(--space-1200)] md:py-[var(--space-600)] lg:py-[var(--space-1000)] xl:py-[var(--space-2100)]">
        <div
          data-node-id="19189:9010"
          className="
            max-w-[calc(100%-91px)]
            sm2:max-w-[249px]
            md:max-w-[280px]
            lg:max-w-[365px]
            xl:max-w-[520px]
          "
        >
          <ContentContainer
            post={post}
            size="responsive"
            width="100%"
            titleTag="h1"
            leadingImageSrc={leadingImageSrc}
            leadingImageAlt={leadingImageAlt}
          />
        </div>
      </div>
    </div>
  );
}

/** The Food Not Bombs file carries its own gray (229), so 1.12 lifts that to white too. */
const TABLET_LOGO_ON_WHITE =
  "md:max-lg:bg-[var(--color-gray-000)] md:max-lg:brightness-[1.12]";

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
                className={`size-full object-contain ${rulePreview.iconWhite ? "print:invert" : TABLET_LOGO_ON_WHITE} ${rulePreview.iconRound ? "md:max-lg:rounded-full" : ""}`}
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
    return <ContentBannerGuideView {...props} />;
  }

  if (props.variant === "useCase") {
    return <ContentBannerUseCaseView {...props} />;
  }

  return <ContentBannerArticleView {...props} />;
}

ContentBannerView.displayName = "ContentBannerView";

export default memo(ContentBannerView);
