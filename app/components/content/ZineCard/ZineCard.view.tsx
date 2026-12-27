"use client";

import { memo } from "react";
import Link from "next/link";
import type { ZineCardViewProps } from "./ZineCard.types";

const VERTICAL = {
  md: {
    card: "md:flex-col-reverse md:justify-end",
    words: "md:flex-none md:gap-[6px] md:px-[18px] md:pt-[28px] md:pb-[30px]",
    title: "md:sr-only",
    gone: "md:hidden",
    coverHeading: "md:order-last md:block md:w-full",
    description: "md:text-small-paragraph",
    cover: "md:w-full",
  },
  lg: {
    card: "lg:flex-col-reverse lg:justify-end",
    words: "lg:flex-none lg:gap-[6px] lg:px-[18px] lg:pt-[28px] lg:pb-[30px]",
    title: "lg:sr-only",
    gone: "lg:hidden",
    coverHeading: "lg:order-last lg:block lg:w-full",
    description: "lg:text-small-paragraph",
    cover: "lg:w-full",
  },
} as const;

function ZineCardView({
  title,
  description,
  dateLine,
  coverSrc,
  coverAlt,
  coverIsTitle,
  color,
  lightWords,
  href,
  verticalFrom,
  className,
}: ZineCardViewProps) {
  const vertical = VERTICAL[verticalFrom];

  return (
    <Link
      href={href}
      data-figma-node="22137:893478"
      className={`relative flex min-h-[240px] w-full bg-[var(--zine-card)] shadow-[0_0_15px_rgb(0_8_51/10%)] outline-none after:pointer-events-none after:absolute after:inset-0 after:border after:border-black/16 focus-visible:shadow-[var(--shadow-focus-default)] ${
        lightWords
          ? "text-[var(--color-gray-000)]"
          : "text-[var(--color-content-invert-brand-navy)]"
      } card-edge ${
        lightWords
          ? "[--card-edge:var(--color-border-default-brand-primary)]"
          : ""
      } ${vertical.card} ${className}`}
      style={{ "--zine-card": color } as React.CSSProperties}
    >
      {/* Alt text cannot change with the width, so the cover is here twice and
          one of the two is always hidden. Otherwise the title is read twice. */}
      {coverIsTitle ? (
        <h3 className={`hidden ${vertical.coverHeading}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={coverSrc}
            alt={title}
            width={368}
            height={460}
            loading="lazy"
            decoding="async"
            className="h-auto w-full"
          />
        </h3>
      ) : null}
      <div
        className={`flex min-w-0 flex-1 flex-col gap-[var(--space-200)] py-[20px] pl-[20px] pr-[12px] ${vertical.words}`}
      >
        {/* The cover is drawn with its title, so the text gives way to it. */}
        <h3
          className={`font-bricolage-grotesque text-xx-small-display ${
            coverIsTitle ? vertical.gone : vertical.title
          }`}
        >
          {title}
        </h3>
        <p className={`text-x-small-paragraph ${vertical.description}`}>
          {description}
        </p>
        <p className="text-x-small-paragraph">{dateLine}</p>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={coverSrc}
        alt={coverIsTitle ? "" : coverAlt}
        width={368}
        height={460}
        loading="lazy"
        decoding="async"
        className={`h-auto w-[min(192px,calc(100%-158px))] shrink-0 self-start ${
          coverIsTitle ? vertical.gone : vertical.cover
        }`}
      />
    </Link>
  );
}

ZineCardView.displayName = "ZineCardView";

export default memo(ZineCardView);
