"use client";

import { memo } from "react";
import Button from "../../buttons/Button";
import { useMessages } from "../../../contexts/MessagesContext";
import { WORKSHOP_SIGNUP_ANCHOR_ID } from "../../../../lib/workshopSignup";

const CARD_CLASS: Record<string, string> = {
  lavender:
    "bg-[var(--color-surface-invert-brand-lavender)] text-[var(--color-content-invert-brand-lavender)]",
  teal: "bg-[var(--color-surface-invert-brand-teal)] text-[var(--color-content-invert-brand-teal)]",
  yellow:
    "bg-[var(--color-surface-invert-brand-secondary)] text-[var(--color-content-invert-brand-secondary)]",
  red: "bg-[var(--color-surface-invert-brand-red)] text-[var(--color-content-invert-brand-red)]",
};

function TableIllustration({
  cards,
  deck,
  prompt,
}: {
  cards: ReadonlyArray<{ id: string; label: string; color: string }>;
  deck: readonly string[];
  prompt: string;
}) {
  return (
    <div
      className="relative flex aspect-square w-full max-w-[704px] flex-col items-center justify-center overflow-hidden rounded-full border border-[var(--color-border-default-secondary)] bg-[var(--color-surface-default-secondary)] px-8 pb-6 pt-10"
      aria-hidden
    >
      <div className="flex w-full max-w-[360px] justify-center gap-2">
        {cards.map((card) => (
          <div
            key={card.id}
            className={`flex h-[110px] w-[22%] items-end rounded-[8px] p-2 text-[12px] font-medium leading-[14px] ${CARD_CLASS[card.color] ?? ""}`}
          >
            {card.label}
          </div>
        ))}
      </div>
      <div className="mt-4 flex w-[140%] justify-center">
        {deck.map((label, index) => (
          <div
            key={label}
            className="flex h-[120px] w-[92px] -mx-3 flex-col items-center justify-end rounded-[6px] border border-[var(--color-border-invert-secondary,#e4e4e4)] bg-white px-2 pb-3 text-center text-[11px] leading-4 text-[var(--color-content-invert-primary)]"
            style={{ transform: `rotate(${(index - 1) * 18}deg)` }}
          >
            <span className="mb-auto mt-2 grid grid-cols-4 gap-1" aria-hidden>
              {Array.from({ length: 8 }).map((_, dot) => (
                <span
                  key={dot}
                  className="size-[3px] rounded-full bg-neutral-300"
                />
              ))}
            </span>
            {label}
          </div>
        ))}
      </div>
      <p className="mt-4 max-w-[240px] rounded-[12px] border border-[var(--color-border-default-secondary)] bg-black px-4 py-3 text-center text-[14px] leading-5 text-white">
        {prompt}
      </p>
    </div>
  );
}

function WorkshopCircleView({ className = "" }: { className?: string }) {
  const copy = useMessages().pages.workshops.circle;

  return (
    <section
      data-figma-node="24264-49598"
      className={`bg-[var(--color-surface-default-primary)] ${className}`}
    >
      <div className="page-container section-space flex flex-col gap-12 lg:grid lg:grid-cols-[387fr_485fr] lg:items-center lg:gap-6">
        <div className="order-2 flex min-w-0 flex-col items-start gap-8 lg:order-1">
          <h2 className="font-bricolage-grotesque text-x-large-heading text-[var(--color-content-default-primary)]">
            {copy.title}
          </h2>
          <div className="flex flex-col gap-5">
            {copy.paragraphs.map((paragraph) => (
              <p
                key={paragraph.slice(0, 24)}
                className="text-medium-paragraph text-[var(--color-content-default-tertiary)]"
              >
                {paragraph}
              </p>
            ))}
          </div>
          <Button
            href={`#${WORKSHOP_SIGNUP_ANCHOR_ID}`}
            size="large"
            className="md:button-m lg:button-l"
          >
            {copy.button}
          </Button>
        </div>
        <div className="order-1 flex min-w-0 justify-center lg:order-2">
          <TableIllustration
            cards={copy.cards}
            deck={copy.deck}
            prompt={copy.prompt}
          />
        </div>
      </div>
    </section>
  );
}

export default memo(WorkshopCircleView);
