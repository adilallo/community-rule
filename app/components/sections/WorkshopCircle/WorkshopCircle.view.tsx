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

/**
 * The deck, from left to right: each card's middle and drop from the middle of
 * the row, in drawing pixels, and its turn. Three cards show their words.
 */
const FAN = [
  { x: -406.7, y: 3.2, turn: -20 },
  { x: -312.2, y: 1.7, turn: -16 },
  { x: -223.8, y: -0.2, turn: -12 },
  { x: -142, y: -2.3, turn: -8, word: 0 },
  { x: -67.2, y: -4.8, turn: -4 },
  { x: 0, y: -7.5, turn: 0, word: 1 },
  { x: 67.2, y: -4.8, turn: 4 },
  { x: 142, y: -2.3, turn: 8, word: 2 },
  { x: 223.8, y: -0.2, turn: 12 },
  { x: 312.2, y: 1.7, turn: 16 },
  { x: 406.7, y: 3.2, turn: 20 },
] as const;

/** `--u` is one drawing pixel, so the whole table shrinks as one picture. */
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
      className="@container w-full max-w-[281px] md:max-w-[704px] lg:max-w-[613px]"
      aria-hidden
    >
      <div className="flex aspect-square flex-col items-center justify-center gap-[calc(32*var(--u))] overflow-hidden rounded-full border border-[var(--color-border-default-secondary)] bg-[var(--color-surface-default-secondary)] pt-[calc(48*var(--u))] pb-[calc(24*var(--u))] [--u:0.532px] md:[--u:1px] lg:[--u:calc(100cqw/613)]">
        <div className="flex gap-[calc(10*var(--u))]">
          {cards.map((card) => (
            <div
              key={card.id}
              className={`flex h-[calc(110.2*var(--u))] w-[calc(85.1*var(--u))] items-end rounded-[calc(7.5*var(--u))] p-[calc(10*var(--u))] text-[length:calc(12*var(--u))] leading-[calc(14*var(--u))] font-medium ${CARD_CLASS[card.color] ?? ""}`}
            >
              {card.label}
            </div>
          ))}
        </div>
        <div className="relative h-[calc(129*var(--u))] w-full">
          {FAN.map((card) => (
            <div
              key={card.x}
              className="absolute top-1/2 left-1/2 flex h-[calc(114*var(--u))] w-[calc(82.3*var(--u))] items-center justify-center rounded-[calc(6.3*var(--u))] border-[length:calc(1.58*var(--u))] border-[var(--color-border-invert-secondary)] bg-[var(--color-surface-invert-primary)] p-[calc(9.5*var(--u))] text-center text-[length:calc(10*var(--u))] leading-[calc(12*var(--u))] font-medium text-[var(--color-content-invert-primary)]"
              style={{
                transform: `translate(calc(-50% + ${card.x} * var(--u)), calc(-50% + ${card.y} * var(--u))) rotate(${card.turn}deg)`,
              }}
            >
              {"word" in card ? (
                deck[card.word]
              ) : (
                <span className="flex w-full flex-wrap gap-[calc(6.33*var(--u))] self-start">
                  {Array.from({ length: 11 }, (_, dot) => (
                    <span
                      key={dot}
                      className="size-[calc(3.17*var(--u))] rounded-full bg-[var(--color-gray-300)]"
                    />
                  ))}
                </span>
              )}
            </div>
          ))}
        </div>
        <p className="w-[calc(242.5*var(--u))] -rotate-2 rounded-[calc(8*var(--u))] border-[length:calc(2*var(--u))] border-[var(--color-border-default-control)] bg-[var(--color-surface-default-primary)] p-[calc(16*var(--u))] text-center font-bricolage-grotesque text-[length:calc(16*var(--u))] leading-[calc(22*var(--u))] font-bold text-balance text-[var(--color-content-default-tertiary)]">
          {prompt}
        </p>
      </div>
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
      <div className="page-container section-space flex flex-col gap-12 lg:grid lg:grid-cols-[515fr_613fr] lg:items-center lg:gap-6">
        <div className="order-2 flex min-w-0 flex-col items-start gap-8 lg:order-1">
          <h2 className="font-bricolage-grotesque text-x-large-heading text-[var(--color-content-default-primary)]">
            {copy.title}
          </h2>
          <div className="flex flex-col gap-6">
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
        <div className="order-1 min-w-0 lg:order-2">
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
