"use client";

import { useEffect, useState } from "react";
import { useTranslation } from "../../../../contexts/MessagesContext";
import ZineArt from "../../_components/ZineArt";
import { DIGITS, SMALL_SOLID } from "./styles";

const MINUTES = 30;
const WHOLE = MINUTES * 60;

/** The dial's center and the length of its lines, in the drawing's own units. */
const CENTER = 204;
const REACH = 153;

const point = (degrees: number) => {
  const angle = (degrees * Math.PI) / 180;
  return `${(CENTER + REACH * Math.sin(angle)).toFixed(1)} ${(CENTER - REACH * Math.cos(angle)).toFixed(1)}`;
};
/** One minute of the half hour. The covers overlap a little, or a hairline shows between them. */
const COVERS = Array.from(
  { length: MINUTES },
  (_, minute) =>
    `M${CENTER} ${CENTER}L${point(minute * 6)}L${point(minute * 6 + 6.2)}Z`,
);

/** The numbered points lie on the same half of the dial and stay. */
const POINTS = [
  [237.1, 80.4],
  [294.5, 113.5],
  [327.6, 170.9],
  [327.6, 237.1],
  [294.5, 294.5],
  [237.1, 327.6],
];

const twoDigits = (number: number) => String(number).padStart(2, "0");

/**
 * Figma: "004" Half an hour (26404:388480). Counts down thirty minutes and
 * takes one mark off the dial for each.
 */
export default function HalfHourClock({
  alt,
  start,
  stop,
  className = "",
}: {
  alt: string;
  start: string;
  stop: string;
  className?: string;
}) {
  const t = useTranslation("pages.blogPost.halfHour");
  const [end, setEnd] = useState<number | null>(null);
  const [left, setLeft] = useState(WHOLE);

  useEffect(() => {
    if (end === null) return;
    // Measured from the end, because a tab in the background ticks less often.
    const tick = () => {
      const seconds = Math.max(0, Math.round((end - Date.now()) / 1000));
      setLeft(seconds);
      if (seconds === 0) setEnd(null);
    };
    const timer = window.setInterval(tick, 250);
    return () => window.clearInterval(timer);
  }, [end]);

  const press = () => {
    setLeft(WHOLE);
    setEnd(end === null ? Date.now() + WHOLE * 1000 : null);
  };

  const minutes = Math.ceil(left / 60);
  const gone = MINUTES - minutes;
  /** Changes every five minutes, so it is read out that often. */
  const lastFive = Math.ceil(minutes / 5) * 5;
  const said =
    left === 0
      ? t("over")
      : lastFive < MINUTES
        ? t("left").replace("{minutes}", () => String(lastFive))
        : "";

  return (
    <div className={`relative ${className}`}>
      <ZineArt
        name="004-clock"
        alt={alt}
        size={[564, 564]}
        phone={[350, 350]}
      />
      <svg
        aria-hidden="true"
        viewBox="36 36 336 336"
        className="pointer-events-none absolute inset-0 size-full large-text:h-auto"
      >
        <mask id="clock-points" maskUnits="userSpaceOnUse">
          <path d="M205.5 36H372V372H203.4V210H205.5Z" fill="#fff" />
          <circle cx={CENTER} cy={CENTER} r={6.5} fill="#000" />
          {POINTS.map(([x, y]) => (
            <circle key={`${x} ${y}`} cx={x} cy={y} r={16.5} fill="#000" />
          ))}
        </mask>
        <g mask="url(#clock-points)" fill="#d3e6ee">
          {COVERS.map((cover, minute) => (
            <path
              key={cover}
              d={cover}
              className={`motion-change ${minute < gone ? "" : "opacity-0"}`}
            />
          ))}
        </g>
      </svg>
      <div className="absolute top-[38%] left-[4%] w-[41%] text-right large-text:static large-text:mt-4 large-text:w-auto large-text:text-left">
        <p
          role="timer"
          className={`text-[40px] leading-[44px] lg:text-[76px] lg:leading-[80px] ${DIGITS}`}
        >
          {twoDigits(Math.floor(left / 60))}:{twoDigits(left % 60)}
        </p>
        <button
          type="button"
          onClick={press}
          className={`mt-1 lg:mt-2 ${SMALL_SOLID}`}
        >
          {end === null ? start : stop}
        </button>
      </div>
      <span role="status" className="sr-only">
        {said}
      </span>
    </div>
  );
}
