"use client";

import { memo } from "react";
import Button from "../../buttons/Button";
import { useMessages } from "../../../contexts/MessagesContext";
import { WORKSHOP_SIGNUP_ANCHOR_ID } from "../../../../lib/workshopSignup";

const CARD_CLASS: Record<string, string> = {
  yellow:
    "bg-[var(--color-surface-invert-brand-secondary)] text-[var(--color-content-invert-brand-secondary)]",
  teal: "bg-[var(--color-surface-invert-brand-teal)] text-[var(--color-content-invert-brand-teal)]",
  lavender:
    "bg-[var(--color-surface-invert-brand-lavender)] text-[var(--color-content-invert-brand-lavender)]",
  red: "bg-[var(--color-surface-invert-brand-red)] text-[var(--color-content-invert-brand-red)]",
};

/** Each card's middle, as drawn in a 564 by 480 picture, and its turn. */
const CARD_PLACE_CLASS = [
  "left-[17.3%] top-[52.1%] -rotate-15",
  "left-[44.2%] top-[31.7%] -rotate-3",
  "left-[58.2%] top-[49.6%] rotate-9",
  "left-[75%] top-[73%] rotate-16",
];

function WorkshopHeroView({
  className = "",
  hasKit,
}: {
  className?: string;
  hasKit: boolean;
}) {
  const copy = useMessages().pages.workshops.hero;
  const href = `#${WORKSHOP_SIGNUP_ANCHOR_ID}`;

  return (
    <section
      data-figma-node="24258-40644"
      className={`bg-[var(--color-surface-default-primary)] ${className}`}
    >
      <div className="page-container flex flex-col gap-6 py-[var(--space-1200)] md:gap-12 md:py-[var(--space-1800)] lg:grid lg:grid-cols-2 lg:items-center lg:pt-[var(--space-2400)] lg:pb-[var(--space-3000)] lg:gap-6">
        <div className="order-2 flex min-w-0 flex-col gap-8 lg:order-1">
          <div className="flex flex-col gap-4">
            <p className="text-small-paragraph text-[var(--color-content-default-tertiary)]">
              {copy.eyebrow}
            </p>
            <h1 className="font-bricolage-grotesque text-small-display text-[var(--color-content-default-primary)] md:text-large-display lg:text-x-large-display">
              {copy.title}
            </h1>
            <p className="text-small-paragraph text-[var(--color-content-default-tertiary)] md:text-large-paragraph">
              {copy.body}
            </p>
          </div>
          <div className="flex flex-col items-start gap-4">
            <Button
              href={href}
              size="medium"
              className="self-start max-md:button-l lg:button-l"
            >
              {copy.button}
            </Button>
            {hasKit ? (
              <div className="flex flex-col items-start gap-1">
                <p className="text-small-paragraph text-[var(--color-content-default-tertiary)] md:text-large-paragraph">
                  {copy.kitLine}
                </p>
                <a
                  href={copy.kitHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={copy.kitLinkLabel}
                  className="text-large-paragraph text-[var(--color-content-default-primary)] underline decoration-1 underline-offset-4 focus-visible:rounded-[var(--radius-100)] focus-visible:outline-none focus-visible:shadow-[var(--shadow-focus-default)]"
                >
                  {copy.kitLink}
                </a>
              </div>
            ) : null}
          </div>
          <p className="border-t border-[var(--color-border-default-secondary)] pt-6 text-x-small-paragraph text-[var(--color-content-default-tertiary)]">
            {copy.credit}
          </p>
        </div>
        <div className="order-1 min-w-0 lg:order-2">
          <div className="flex flex-col md:hidden">
            {copy.cards.map((card, index) => (
              <div
                key={card.id}
                className={`h-[151px] rounded-[var(--radius-400)] px-4 py-6 ${CARD_CLASS[card.color] ?? ""} ${index > 0 ? "-mt-[89px]" : ""}`}
              >
                <p className="font-bricolage-grotesque text-small-heading">
                  {card.label}
                </p>
              </div>
            ))}
          </div>
          <div className="mx-auto hidden max-w-[529px] md:@container md:block lg:max-w-[564px]">
            <div className="relative aspect-[564/480]">
              {copy.cards.map((card, index) => (
                <div
                  key={card.id}
                  className={`absolute aspect-[3/4] w-[33.4%] -translate-1/2 rounded-[2.84cqw] px-[2.84cqw] py-[4.26cqw] ${CARD_CLASS[card.color] ?? ""} ${CARD_PLACE_CLASS[index] ?? ""}`}
                >
                  <p className="font-bricolage-grotesque text-[4.26cqw] leading-[1.33] font-bold">
                    {card.label}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default memo(WorkshopHeroView);
