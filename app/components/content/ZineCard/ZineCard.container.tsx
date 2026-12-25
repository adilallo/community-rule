"use client";

/**
 * Figma: ZineThumbnail (22137:893478 beside the words, 22137:893492 above
 * them). The card of one Anthology zine, or of the guide (25386:169122,
 * 25386:169089): its cover, then the words on the cover's own color.
 */
import { memo } from "react";
import { useTranslation } from "../../../contexts/MessagesContext";
import ZineCardView from "./ZineCard.view";
import type { ZineCardProps } from "./ZineCard.types";

function formatDate(isoDate: string): string {
  return new Date(isoDate).toLocaleDateString("en-GB", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

const ZineCardContainer = memo<ZineCardProps>(
  ({
    title,
    description,
    date,
    card,
    coverIsTitle = false,
    href,
    verticalFrom = "md",
    className = "",
  }) => {
    const t = useTranslation("pages.blogPost.card");

    return (
      <ZineCardView
        title={title}
        description={description}
        dateLine={
          card.minutes === undefined
            ? formatDate(date)
            : t("dateLine")
                .replace("{date}", formatDate(date))
                .replace("{minutes}", String(card.minutes))
        }
        coverSrc={`/content/blog/${card.cover}`}
        coverAlt={card.coverAlt ?? ""}
        coverIsTitle={coverIsTitle}
        color={card.color}
        lightWords={card.lightWords ?? false}
        href={href}
        verticalFrom={verticalFrom}
        className={className}
      />
    );
  },
);

ZineCardContainer.displayName = "ZineCard";

export default ZineCardContainer;
