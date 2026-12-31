"use client";

import { useRef, useState } from "react";
import { keptWords, withWord } from "../../../../../lib/keptPart";
import { useTranslation } from "../../../../contexts/MessagesContext";
import { FOCUS } from "../../_components/focus";
import { useKept } from "../../_components/useKept";
import ZineArt from "../../_components/ZineArt";
import { ZineGrid } from "../../_components/ZineLayout";
import { CASLON, OUTLINED } from "./buttons";

export interface Way {
  name: string;
  /** The end of its files' names, `001-note-…` and `001-sort-…`. */
  file: string;
  text: string;
  /** The name as it stands in the grid, one line each. */
  lines: readonly string[];
}

const kept = keptWords("zine-001-sort");

/** The answers in the order of the ways: the first digit of a way's number, the second. */
const QUESTIONS = ["undo", "who"] as const;
type Question = (typeof QUESTIONS)[number];

/** Which ways fit both questions as far as they are answered. */
const fits = (way: number, words: Readonly<Record<string, string>>) =>
  [way >> 1, way & 1].every((answer, index) => {
    const given = words[QUESTIONS[index]];
    return given === undefined || given === String(answer);
  });

const SCALE =
  "[--s:calc(100cqw/280)] min-[375px]:[--s:calc(100cqw/350)] md:[--s:calc(100cqw/704)] lg:[--s:calc(100cqw/662)]";
const ROWS =
  "grid-rows-[auto_auto_calc(120*var(--s))_48px_auto_calc(250*var(--s))] md:grid-rows-[auto_auto_calc(210*var(--s))_48px_auto_calc(420*var(--s))]";

type Size = readonly [number, number];
/** Each way's place in the grid, its name's place, and its drawing at 1280, 768, 390 and 320. */
const CELLS: {
  cell: string;
  mark: string;
  sizes: readonly [Size, Size, Size, Size];
}[] = [
  {
    cell: "col-start-1 row-start-3",
    mark: "top-1",
    sizes: [
      [264.8, 210],
      [281.6, 210],
      [140, 120],
      [117.4, 120],
    ],
  },
  {
    cell: "col-start-1 row-start-6",
    mark: "bottom-2.5 md:bottom-4",
    sizes: [
      [264.8, 420],
      [281.6, 420],
      [140, 250],
      [117.4, 250],
    ],
  },
  {
    cell: "col-start-2 row-start-2 row-end-4",
    mark: "top-[46px] md:top-12",
    sizes: [
      [397.2, 254],
      [422.4, 254],
      [210, 164],
      [162.6, 164],
    ],
  },
  {
    cell: "col-start-2 row-start-5 row-end-7",
    mark: "bottom-2.5 md:bottom-4",
    sizes: [
      [397.2, 512],
      [422.4, 512],
      [210, 342],
      [162.6, 342],
    ],
  },
];

const ANSWERS: Record<Question, readonly [string, string]> = {
  undo: ["col-start-1 row-start-1", "col-start-2 row-start-1"],
  who: [
    "col-start-1 row-start-2 pl-2 md:pl-3.5",
    "col-start-1 row-start-5 pl-2 md:pl-3.5",
  ],
};

/**
 * Figma: "001" Four speeds (26404:382916). Two questions about a decision light
 * up the ways to decide that fit it.
 */
export default function SortADecision({
  ways,
  answers,
  alt,
  clear,
  className = "",
}: {
  /** In the order of the answers: both first, second only, first only, neither. */
  ways: readonly Way[];
  answers: Record<Question, readonly [string, string]>;
  alt: string;
  clear: string;
  className?: string;
}) {
  const t = useTranslation("pages.blogPost.sortADecision");
  const { value } = useKept(kept);
  const [said, setSaid] = useState("");
  const first = useRef<HTMLInputElement>(null);

  const answered = QUESTIONS.some((question) => value[question]);
  const dim = (way: number) =>
    `motion-change ${answered && !fits(way, value) ? "opacity-[0.18]" : ""}`;

  const answer = (question: Question, given: string) => {
    kept.update((words) => withWord(words, question, given));
    const names = ways
      .filter((_, way) => fits(way, { ...value, [question]: given }))
      .map(({ name }) => name);
    setSaid(t("fits").replace("{ways}", () => names.join(", ")));
  };

  return (
    <ZineGrid className={className}>
      <ul className="flex flex-col gap-7 md:max-lg:mb-10 lg:col-span-5 lg:self-center lg:pr-6 lg:large-text:col-span-full lg:large-text:pr-0">
        {ways.map(({ name, file, text }, way) => (
          <li key={file} className={`flex gap-4 md:gap-6 ${dim(way)}`}>
            <ZineArt
              name={`001-note-${file}`}
              alt=""
              size={[56, 56]}
              className="-mt-1.5 max-w-10 shrink-0 md:max-w-14"
            />
            <p>
              <strong>{name}.</strong> {text}
            </p>
          </li>
        ))}
      </ul>
      <div
        role="group"
        aria-label={alt}
        className={`@container max-md:mt-10 lg:col-span-7 lg:large-text:col-span-full lg:large-text:mt-10 ${SCALE}`}
      >
        {/* Only the questions stay with larger text: the names are in the list. */}
        <div
          className={`relative grid grid-cols-[2fr_3fr] large-text:flex large-text:flex-col large-text:gap-2 ${ROWS}`}
        >
          {ways.map(({ file, lines }, way) => {
            const { cell, mark, sizes } = CELLS[way];
            return (
              <div
                key={file}
                className={`relative large-text:hidden ${cell} ${dim(way)}`}
              >
                <ZineArt
                  name={`001-sort-${file}`}
                  alt=""
                  size={sizes[0]}
                  tablet={sizes[1]}
                  phone={sizes[2]}
                  small={sizes[3]}
                  className="absolute inset-x-0 bottom-0"
                />
                <span
                  className={`${CASLON} absolute left-[7px] text-[24px] leading-[26px] whitespace-nowrap md:left-3.5 md:text-[38px] md:leading-[42px] ${mark}`}
                >
                  {lines.map((line) => (
                    <span
                      key={line}
                      className="mt-[3px] block w-fit bg-[#ffe800] px-1.5 pb-px md:px-2.5 md:pb-0.5"
                    >
                      {line}
                    </span>
                  ))}
                </span>
              </div>
            );
          })}
          <div className="pointer-events-none col-span-2 col-start-1 row-start-2 row-end-7 border-[1.5px] border-black large-text:hidden" />
          <div className="pointer-events-none col-start-2 row-start-2 row-end-7 border-l-[1.5px] border-black large-text:hidden" />
          <svg
            aria-hidden="true"
            viewBox="0 0 1 48"
            preserveAspectRatio="none"
            className="col-span-2 col-start-1 row-start-4 h-12 w-full overflow-visible large-text:hidden"
          >
            <path
              d="M0 0H1M0 12H1M0 24H1M0 36H1M0 48H1"
              stroke="#000"
              strokeWidth={0.8}
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          {QUESTIONS.map((question) => (
            <div
              key={question}
              role="radiogroup"
              aria-label={t(question)}
              className="contents"
            >
              {answers[question].map((words, index) => (
                <label
                  key={words}
                  className={`relative flex min-h-11 cursor-pointer items-center gap-[7px] text-xs leading-4 min-[375px]:text-[13px] md:gap-2.5 md:text-[17px] md:leading-6 large-text:pl-0 ${ANSWERS[question][index]}`}
                >
                  <input
                    ref={question === "undo" && index === 0 ? first : null}
                    type="radio"
                    name={`sort-${question}`}
                    checked={value[question] === String(index)}
                    onChange={() => answer(question, String(index))}
                    className={`size-6 shrink-0 appearance-none rounded-full border-[1.5px] border-black bg-white checked:bg-black checked:shadow-[inset_0_0_0_4px_#fff] ${FOCUS}`}
                  />
                  {words}
                </label>
              ))}
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={() => {
            kept.clear();
            setSaid(t("cleared"));
            first.current?.focus();
          }}
          className={`mt-5 ${OUTLINED}`}
        >
          {clear}
        </button>
        <span role="status" className="sr-only">
          {said}
        </span>
      </div>
    </ZineGrid>
  );
}
