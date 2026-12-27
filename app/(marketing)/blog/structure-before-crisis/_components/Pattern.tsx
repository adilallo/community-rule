import type { ReactNode } from "react";
import Art from "./Art";
import { pattern, patternId, type PatternNumber } from "./patterns";
import { LEAGUE, NARROW, TITLE } from "./styles";

/** The pattern's number, its sign and its piece of the tent. */
export function PatternHead({
  number,
  className = "text-[#f0372e]",
}: {
  number: PatternNumber;
  className?: string;
}) {
  return (
    <div className="mb-3.5 flex items-center gap-4">
      <span
        className={`${LEAGUE} text-[58px] leading-[0.9] lg:text-[84px] ${className}`}
      >
        {number}
      </span>
      <Art name={`sign-${number}`} className="h-auto w-[58px] lg:w-[84px]" />
      <Art
        name={`piece-${number}`}
        className="ml-auto h-auto w-[74px] lg:w-[104px]"
      />
    </div>
  );
}

/** Both lists of patterns link here, and focus moves along with the page. */
export function PatternTitle({
  number,
  className = "mb-[22px] lg:mb-[30px] lg:text-[86px]",
}: {
  number: PatternNumber;
  className?: string;
}) {
  const [first, second] = pattern(number).title;

  return (
    <h3
      id={patternId(number)}
      tabIndex={-1}
      className={`${TITLE} scroll-mt-8 outline-none text-[50px] leading-[0.84] tracking-[-0.035em] max-[375px]:text-[41px] ${className}`}
    >
      {first} <br />
      {second}
    </h3>
  );
}

export function PatternText({
  number,
  columns = false,
  className = "",
}: {
  number: PatternNumber;
  columns?: boolean;
  className?: string;
}) {
  return (
    <div
      className={`grid gap-[0.8em] ${columns ? "lg:grid-cols-2 lg:gap-x-12" : ""} ${className}`}
    >
      {pattern(number).text.map((paragraph) => (
        <p key={paragraph}>{paragraph}</p>
      ))}
    </div>
  );
}

export function Caption({
  className = "",
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <p
      className={`${NARROW} text-[15px] leading-[1.35] tracking-[0.004em] ${className}`}
    >
      {children}
    </p>
  );
}

export function PatternCaption({
  number,
  className = "mt-3",
}: {
  number: PatternNumber;
  className?: string;
}) {
  return <Caption className={className}>{pattern(number).caption}</Caption>;
}
