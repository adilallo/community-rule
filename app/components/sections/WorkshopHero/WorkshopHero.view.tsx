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

const DESKTOP_CARD_CLASS = [
  "left-[8%] top-[18%] w-[46%] -rotate-3",
  "left-[28%] top-[8%] w-[42%] rotate-[9deg]",
  "left-0 top-[34%] w-[48%] -rotate-[15deg]",
  "left-[36%] top-[42%] w-[52%] rotate-[16deg]",
];

function WorkshopHeroView({ className = "" }: { className?: string }) {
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
            <p className="x-small-label-caps text-[var(--color-content-default-tertiary)]">
              {copy.eyebrow}
            </p>
            <h1 className="font-bricolage-grotesque text-small-display text-[var(--color-content-default-primary)] md:text-large-display lg:text-x-large-display">
              {copy.title}
            </h1>
            <p className="text-small-paragraph text-[var(--color-content-default-tertiary)] md:text-large-paragraph">
              {copy.body}
            </p>
          </div>
          <Button
            href={href}
            size="large"
            className="self-start md:button-m lg:button-l"
          >
            {copy.button}
          </Button>
          <p className="border-t border-[var(--color-border-default-secondary)] pt-6 text-x-small-paragraph text-[var(--color-content-default-tertiary)]">
            {copy.credit}
          </p>
        </div>
        <div className="order-1 min-w-0 lg:order-2">
          <div className="flex flex-col lg:hidden">
            {copy.cards.map((card, index) => (
              <div
                key={card.id}
                className={`rounded-[16px] px-4 py-6 ${CARD_CLASS[card.color] ?? ""} ${index > 0 ? "-mt-3" : ""}`}
              >
                <p className="small-heading">{card.label}</p>
              </div>
            ))}
          </div>
          <div className="relative hidden h-[480px] lg:block">
            {copy.cards.map((card, index) => (
              <div
                key={card.id}
                className={`absolute rounded-[16px] px-4 py-6 ${CARD_CLASS[card.color] ?? ""} ${DESKTOP_CARD_CLASS[index] ?? ""}`}
              >
                <p className="small-heading">{card.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export default memo(WorkshopHeroView);
