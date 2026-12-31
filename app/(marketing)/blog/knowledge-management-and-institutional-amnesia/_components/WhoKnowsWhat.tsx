"use client";

import { useState } from "react";
import { useTranslation } from "../../../../contexts/MessagesContext";
import { FOCUS } from "../../_components/focus";
import { DIGITS, SANS, SIZE_14 } from "./styles";

const PEOPLE = [1, 2, 3, 4, 5, 6, 7];
const FIRST_AWAY = 5;

const CAPTION = `text-[15px] leading-[21px] lg:text-[17px] lg:leading-6 ${SANS}`;
const SMALL = `${SIZE_14} lg:text-[16px] lg:leading-[21px] ${SANS}`;
const COLUMNS = "lg:grid lg:grid-cols-[minmax(0,1fr)_66.04%]";

/** A person's hill. The dashed one takes its place when they are away. */
function Hill({
  person,
  away,
  alt,
  className,
}: {
  person: number;
  away: boolean;
  alt: string;
  className: string;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- small SVG drawings that need no resizing
    <img
      src={`/content/blog/zines/004-hill-${person}${away ? "-gone" : ""}.svg`}
      alt={alt}
      width={100}
      height={136}
      className={`w-auto max-w-none ${className}`}
    />
  );
}

/**
 * Figma: "004" fig. 1 (26404:388480). A press on a hill takes that person away
 * and shows what nobody else knows.
 */
export default function WhoKnowsWhat({
  title,
  summary,
  after,
  hint,
  known,
  alone,
  gone,
}: {
  title: string;
  summary: string;
  /** Shown while someone is away. */
  after: string;
  hint: string;
  /** What the group knows, and the numbers of the people who know it. */
  known: readonly { thing: string; people: readonly number[] }[];
  alone: string;
  gone: string;
}) {
  const t = useTranslation("pages.blogPost.whoKnows");
  const [away, setAway] = useState<number | null>(FIRST_AWAY);
  const [said, setSaid] = useState("");

  const lost = (person: number | null) =>
    known.filter(({ people }) => people.length === 1 && people[0] === person)
      .length;
  const count = lost(away);

  const press = (person: number) => {
    const next = away === person ? null : person;
    setAway(next);
    setSaid(
      next === null
        ? t("everyone")
        : t("away")
            .replace("{person}", () => String(next))
            .replace("{count}", () => String(lost(next))),
    );
  };

  const cellName = (person: number, people: readonly number[]) => {
    const key =
      person !== away ? "knows" : people.length === 1 ? "onlyKnew" : "knew";
    return t(key).replace("{person}", () => String(person));
  };

  return (
    <figure className="lg:col-span-full">
      <figcaption className={CAPTION}>
        <strong className="font-bold">{title}</strong>
        <br />
        {summary}
      </figcaption>
      <p
        className={`mt-3.5 font-bold! ${CAPTION} ${away === null ? "invisible" : ""}`}
      >
        {after}
      </p>
      <div className={`mt-6 lg:mt-[30px] lg:items-end ${COLUMNS}`}>
        <p className={`pb-2 lg:pb-3 ${SMALL}`}>{hint}</p>
        <div className="mt-2.5 grid grid-cols-7 pb-1 lg:mt-0 lg:pb-0">
          {PEOPLE.map((person) => (
            <button
              key={person}
              type="button"
              aria-label={t("take").replace("{person}", () => String(person))}
              aria-pressed={away === person}
              onClick={() => press(person)}
              className={`flex h-13 cursor-pointer justify-center lg:h-[78px] ${FOCUS}`}
            >
              {/* Both are on the page, so the first press does not wait for a file. */}
              <Hill
                person={person}
                away={false}
                alt=""
                className={`h-full ${away === person ? "hidden" : ""}`}
              />
              <Hill
                person={person}
                away
                alt=""
                className={`h-full ${away === person ? "" : "hidden"}`}
              />
            </button>
          ))}
        </div>
      </div>
      <ul className="border-b border-current">
        {known.map(({ thing, people }) => (
          <li
            key={thing}
            className={`break-inside-avoid border-t border-current lg:h-[61px] lg:items-center lg:large-text:h-auto lg:large-text:py-2 ${COLUMNS}`}
          >
            <span
              className={`block pt-2 text-[15px] leading-5 font-semibold! lg:p-0 lg:text-[18px] lg:leading-[23px] ${SANS}`}
            >
              {thing}
            </span>
            <span className="grid h-[54px] grid-cols-7 place-items-center lg:h-[60px]">
              {PEOPLE.map((person) =>
                people.includes(person) ? (
                  <span key={person} className="relative">
                    <Hill
                      person={person}
                      away={person === away}
                      alt={cellName(person, people)}
                      className="h-11 lg:h-[60px]"
                    />
                    {person === away && people.length === 1 ? (
                      <span
                        aria-hidden="true"
                        className="absolute inset-0 flex items-center justify-center pt-1 pl-px text-[15px] lg:pt-[5px] lg:text-[20px]"
                      >
                        ?
                      </span>
                    ) : null}
                  </span>
                ) : (
                  <span
                    key={person}
                    className="size-1 rounded-full bg-current"
                  />
                ),
              )}
            </span>
          </li>
        ))}
      </ul>
      <p
        className={`mt-3.5 flex flex-wrap items-center gap-x-3 lg:gap-x-9 ${SMALL}`}
      >
        <span
          className={`text-[64px] leading-none font-normal lg:-mr-6 lg:text-[96px] lg:leading-[90px] ${DIGITS}`}
        >
          {count}
        </span>{" "}
        <span>{alone}</span>{" "}
        <span className={`max-lg:w-full ${count ? "" : "invisible"}`}>
          {gone}
        </span>
      </p>
      <span role="status" className="sr-only">
        {said}
      </span>
    </figure>
  );
}
