"use client";

import {
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { FOCUS } from "../../_components/focus";
import { MONO } from "./styles";

/** A finger never holds quite still, so a shorter way is still a press. */
const DRAG_FROM = 5;
const STEP = 16;
const STEPS: Record<string, [number, number]> = {
  ArrowLeft: [-STEP, 0],
  ArrowRight: [STEP, 0],
  ArrowUp: [0, -STEP],
  ArrowDown: [0, STEP],
};

interface LooseCard {
  /** The drawing's file, and its width and height. */
  art: string;
  size: readonly [width: number, height: number];
  /** In percent of the table. */
  left: number;
  top: number;
  /** In degrees. */
  tilt: number;
  words: ReactNode;
}

interface Moved {
  /** In widths of the card, so that a card stays on a table that gets narrower. */
  x: number;
  y: number;
  tilt: number;
  over: number;
}

const between = (value: number, low: number, high: number) =>
  Math.max(low, Math.min(high, value));

const turned = (tilt: number) => {
  const next = tilt > 0 ? -tilt - 1.5 : -tilt + 1.5;
  return Math.abs(next) > 8 ? Math.sign(next) * 2 : next;
};

/** Figma: "010" Hold loosely (26404:396781). Six cards that lie loose on the page. */
export default function LooseCards({
  label,
  cards,
  className = "",
}: {
  label: string;
  cards: readonly LooseCard[];
  className?: string;
}) {
  const [moved, setMoved] = useState<Moved[]>(() =>
    cards.map(({ tilt }) => ({ x: 0, y: 0, tilt, over: 0 })),
  );
  const held = useRef<{ x: number; y: number; from: Moved } | null>(null);
  const dragged = useRef(false);

  /** The card in hand also comes to lie on top. */
  const change = (index: number, how: (_card: Moved) => Partial<Moved>) =>
    setMoved((all) => {
      const others = all.filter((_, at) => at !== index);
      const over = Math.max(0, ...others.map((card) => card.over)) + 1;
      return all.map((card, at) =>
        at === index ? { ...card, over, ...how(card) } : card,
      );
    });

  /** `from` plus a way in pixels, as far as the table goes. */
  const place = (
    card: HTMLElement,
    from: Moved,
    [across, down]: readonly [number, number],
  ) => {
    const table = card.parentElement!;
    const { offsetLeft: left, offsetTop: top } = card;
    const width = card.offsetWidth || 1;
    return {
      x:
        between(
          from.x * width + across,
          -left,
          table.clientWidth - width - left,
        ) / width,
      y: between(
        from.y + down,
        -top,
        table.clientHeight - card.offsetHeight - top + 10,
      ),
    };
  };

  const pickUp = (event: PointerEvent<HTMLElement>, index: number) => {
    if (event.button !== 0) return;
    dragged.current = false;
    held.current = { x: event.clientX, y: event.clientY, from: moved[index] };
    event.currentTarget.setPointerCapture(event.pointerId);
    change(index, () => ({}));
  };

  const move = (event: PointerEvent<HTMLElement>, index: number) => {
    const start = held.current;
    if (!start) return;
    const way = [event.clientX - start.x, event.clientY - start.y] as const;
    if (!dragged.current && Math.hypot(...way) < DRAG_FROM) return;
    dragged.current = true;
    const next = place(event.currentTarget, start.from, way);
    change(index, () => next);
  };

  const drop = () => {
    held.current = null;
  };

  const nudge = (event: KeyboardEvent<HTMLElement>, index: number) => {
    const way = STEPS[event.key];
    if (!way) return;
    event.preventDefault();
    const card = event.currentTarget;
    change(index, (from) => place(card, from, way));
  };

  return (
    <div
      role="group"
      aria-label={label}
      className={`relative isolate h-[470px] md:h-[520px] large-text:grid large-text:h-auto large-text:grid-cols-1 large-text:gap-6 md:large-text:grid-cols-2 lg:large-text:grid-cols-3 ${className}`}
    >
      {cards.map(({ art, size: [width, height], left, top, words }, index) => {
        const { x, y, tilt, over } = moved[index];
        return (
          <button
            key={art}
            type="button"
            onPointerDown={(event) => pickUp(event, index)}
            onPointerMove={(event) => move(event, index)}
            onPointerUp={drop}
            onPointerCancel={drop}
            onKeyDown={(event) => nudge(event, index)}
            onClick={(event) => {
              // The click that ends a drag. A key press has no `detail`.
              if (dragged.current && event.detail > 0) return;
              change(index, (card) => ({ tilt: turned(card.tilt) }));
            }}
            style={{
              left: `${left}%`,
              top: `${top}%`,
              zIndex: over,
              transform: `translate(${x * 100}%, ${y}px) rotate(${tilt}deg)`,
            }}
            className={`absolute w-2/5 cursor-grab touch-pan-y text-center text-[15px] leading-[22px] whitespace-nowrap decoration-[1.5px] underline-offset-4 select-none hover:underline active:cursor-grabbing min-[375px]:text-[18px] md:text-[21px] md:leading-[25px] large-text:static large-text:w-auto large-text:justify-self-center large-text:text-[18px] large-text:whitespace-normal ${MONO} ${FOCUS}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- a small drawing, already at its size */}
            <img
              src={`/content/blog/zines/${art}.webp`}
              alt=""
              width={width}
              height={height}
              loading="lazy"
              draggable={false}
              className="pointer-events-none mx-auto mb-2 h-[66px] w-auto min-[375px]:h-[78px] md:h-[104px]"
            />
            {words}
          </button>
        );
      })}
    </div>
  );
}
