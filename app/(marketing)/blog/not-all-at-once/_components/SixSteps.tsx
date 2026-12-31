"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type ReactNode,
} from "react";
import { printPart } from "../../../../../lib/printPart";
import { useTranslation } from "../../../../contexts/MessagesContext";
import { FOCUS } from "../../_components/focus";
import { ZineGrid } from "../../_components/ZineLayout";
import { useKept } from "../../_components/useKept";
import {
  SEASONS,
  isFull,
  stair,
  takeItBack,
  takeStep,
  waitASeason,
  writeCheck,
  type Step,
} from "./stair";
import { CAPTION, MONO, SANS, SOLID } from "./styles";

/** How long "Not all at once" stands under the buttons. */
const SHOWN_FOR = 2600;

interface SixStepsLabels {
  own: string;
  add: string;
  wait: string;
  back: string;
  season: string;
  check: string;
  /** What a second step in one season gets. */
  full: string;
  print: string;
  clear: string;
}

const Crossed = () => (
  <svg
    viewBox="0 0 180 75"
    preserveAspectRatio="none"
    aria-hidden="true"
    className="absolute top-0 -left-1.5 h-11 w-[96%] fill-[#ee3f27] lg:h-[75px]"
  >
    <path d="M4.4 61.4L6.1 60.8L8.2 60.8L10.4 60.6L12.7 59.6L15.4 58.8L18.3 58.3L21.1 57.2L24.2 56.2L27.6 55.6L30.9 54.6L34.2 53.3L37.7 52.5L41.2 51.5L44.5 50.0L47.9 49.1L51.4 48.2L54.6 46.8L57.8 45.8L61.0 45.2L63.9 44.2L66.8 43.2L69.9 42.8L72.9 42.1L75.9 40.9L79.0 40.4L82.1 39.8L85.1 38.6L88.1 37.6L91.2 37.0L94.2 35.8L97.1 34.5L100.2 33.8L103.2 32.7L106.1 31.3L109.1 30.5L112.1 29.8L115.0 28.5L117.9 27.7L120.9 27.2L124.0 26.1L127.2 25.0L130.6 24.4L133.9 23.4L137.2 22.0L140.7 21.2L144.2 20.2L147.4 18.7L150.8 17.8L154.1 17.1L157.2 15.8L160.3 14.8L163.3 14.4L166.0 13.4L168.5 12.2L170.9 11.6L173.0 10.9L174.7 9.6L176.3 9.0L175.7 7.0L174.0 7.2L171.9 7.1L169.8 7.8L167.4 8.2L164.7 8.5L162.0 9.6L159.0 10.2L155.9 11.1L152.8 12.2L149.3 12.6L146.0 13.7L142.6 14.7L139.0 15.1L135.6 16.4L132.2 17.2L128.7 17.9L125.5 19.3L122.2 19.9L119.1 20.9L116.3 22.1L113.2 22.5L110.3 23.7L107.3 24.5L104.2 25.0L101.2 26.1L98.1 26.6L95.0 27.3L92.0 28.4L88.8 28.8L85.7 29.8L82.8 30.9L79.6 31.4L76.7 32.8L73.7 33.8L70.7 34.6L67.9 36.1L64.8 36.9L61.9 37.9L59.1 39.2L55.9 39.8L52.7 41.1L49.5 42.2L45.9 42.9L42.6 44.3L39.1 45.3L35.6 46.2L32.4 47.7L28.9 48.6L25.7 49.8L22.6 51.3L19.5 51.9L16.6 53.3L13.9 54.3L11.2 54.8L9.0 56.2L6.9 57.0L5.0 57.7L3.7 59.0z" />
    <path d="M7.5 11.3L8.9 12.6L10.5 13.9L12.6 14.7L14.9 15.6L17.4 16.7L20.3 17.3L23.2 18.0L26.2 19.5L29.3 20.5L32.7 21.3L35.9 22.8L39.2 24.2L42.7 25.0L46.0 26.2L49.3 27.6L52.8 28.3L56.1 29.1L59.2 30.3L62.2 31.0L65.2 31.5L68.1 32.6L71.0 33.6L74.1 34.2L77.1 35.3L80.0 36.7L83.2 37.4L86.2 38.5L89.2 39.9L92.3 40.8L95.4 41.5L98.4 42.8L101.4 43.8L104.6 44.2L107.5 45.3L110.4 46.4L113.5 46.9L116.3 47.8L119.0 49.1L122.2 49.9L125.5 50.9L128.6 52.5L132.0 53.7L135.4 54.5L138.7 56.0L142.0 57.3L145.5 58.0L148.7 59.0L151.8 60.3L155.0 60.9L158.0 61.5L160.8 62.5L163.5 63.0L166.0 63.2L168.1 63.9L170.0 64.5L171.8 64.4L172.1 63.6L170.8 62.4L168.9 61.7L166.8 60.9L164.8 59.3L162.2 58.4L159.6 57.0L156.9 55.5L153.8 54.6L150.8 53.0L147.7 51.7L144.3 50.8L141.1 49.2L137.6 48.3L134.1 47.3L130.9 45.9L127.4 45.3L124.1 44.2L121.0 43.0L118.0 42.5L115.2 41.3L112.3 40.4L109.2 39.7L106.3 38.3L103.2 37.7L100.1 36.8L97.1 35.6L93.9 35.2L90.8 34.3L87.7 33.4L84.4 33.1L81.4 32.0L78.3 31.4L75.1 30.8L72.2 29.6L69.2 29.0L66.3 28.0L63.5 26.7L60.6 26.1L57.6 24.6L54.4 23.3L51.0 22.5L47.9 20.9L44.4 19.9L41.0 18.9L37.8 17.3L34.3 16.6L31.1 15.4L28.1 14.0L24.9 13.3L22.2 11.9L19.5 10.8L16.9 10.1L14.6 8.9L12.3 8.8L10.2 8.7L8.6 8.2z" />
  </svg>
);

/** "one-page" stays on one line. A group can write a longer one, which must be able to break. */
const keepWhole = (words: string) =>
  words.split(/(\S+-\S+)/).map((part, index) =>
    index % 2 && part.length < 16 ? (
      <span key={index} className="whitespace-nowrap">
        {part}
      </span>
    ) : (
      part
    ),
  );

/** Figma: "010" fig. 6 (26404:396781). The stair of six steps, one for each season. */
export default function SixSteps({
  id: anchor,
  alt,
  steps,
  labels,
  children,
}: {
  id: string;
  alt: string;
  /** The zine's own plan. */
  steps: readonly string[];
  labels: SixStepsLabels;
  /** The caption. */
  children: ReactNode;
}) {
  const t = useTranslation("pages.blogPost.sixSteps");
  const { value } = useKept(stair);
  const [own, setOwn] = useState("");
  const [said, setSaid] = useState("");
  /** What a press could not take, and how often that happened. */
  const [refused, setRefused] = useState<{ step: Step; count: number }>();
  const figure = useRef<HTMLElement>(null);
  const wait = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!refused) return;
    const timer = setTimeout(() => setRefused(undefined), SHOWN_FOR);
    return () => clearTimeout(timer);
  }, [refused]);

  const wordsOf = (step: Step) =>
    typeof step === "number" ? steps[step] : step;

  const say = (key: string, words: Record<string, string> = {}) => {
    setRefused(undefined);
    setSaid(
      Object.entries(words).reduce(
        (text, [name, word]) => text.replace(`{${name}}`, () => word),
        t(key),
      ),
    );
  };

  const take = (step: Step) => {
    if (isFull(value)) {
      setSaid("");
      setRefused((last) => ({ step, count: (last?.count ?? 0) + 1 }));
      return false;
    }
    stair.update((now) => takeStep(now, step));
    say("taken", {
      step: wordsOf(step),
      season: String(value.season + 1),
    });
    return true;
  };

  const add = (event: FormEvent) => {
    event.preventDefault();
    const words = own.trim();
    if (!words || value.plan.some((step) => wordsOf(step) === words)) return;
    if (take(words)) setOwn("");
  };

  const waitOne = () => {
    const next = waitASeason(value);
    if (next === value) return;
    stair.update(waitASeason);
    say("season", { season: String(next.season + 1) });
  };

  const back = () => {
    const next = takeItBack(value);
    if (next === value) return;
    if (isFull(value)) {
      say("back", { step: wordsOf(value.plan[value.season]) });
    } else {
      say("season", { season: String(next.season + 1) });
    }
    stair.update(takeItBack);
  };

  return (
    <figure ref={figure} id={anchor} className="mt-14">
      <div className="lg:relative lg:h-[720px] lg:large-text:h-auto print:h-auto">
        <ZineGrid className="lg:absolute lg:inset-x-0 lg:top-6 lg:large-text:static print:hidden">
          <div className="max-lg:mb-8 lg:col-span-full lg:max-w-[540px] lg:large-text:mb-8 lg:large-text:max-w-none">
            <form
              onSubmit={add}
              className="flex items-end gap-4 large-text:flex-wrap"
            >
              <label
                className={`min-w-0 flex-[1_1_200px] text-[17px] leading-6 ${MONO}`}
              >
                {labels.own}
                <input
                  value={own}
                  autoComplete="off"
                  onChange={(event) => setOwn(event.target.value)}
                  className={`block h-10 w-full large-text:h-auto rounded-none border-b-[1.5px] border-[#12110e] bg-transparent [color-scheme:light] ${FOCUS}`}
                />
              </label>
              <button type="submit" className={SOLID}>
                {labels.add}
              </button>
            </form>
            <div className="mt-5 flex flex-wrap gap-3">
              <button
                ref={wait}
                type="button"
                onClick={waitOne}
                className={SOLID}
              >
                {labels.wait}
              </button>
              <button type="button" onClick={back} className={SOLID}>
                {labels.back}
              </button>
            </div>
            <p
              role="status"
              className={`mt-4 min-h-[30px] text-[24px] leading-[29px] font-bold text-[#ee3f27] italic ${MONO}`}
            >
              {refused ? (
                <span key={refused.count}>{labels.full}</span>
              ) : (
                <span className="sr-only">{said}</span>
              )}
            </p>
          </div>
        </ZineGrid>
        <ol
          aria-label={alt}
          className="flex flex-col-reverse [--in:3.6%] min-[375px]:[--in:6.4%] md:[--in:9%] lg:block lg:large-text:flex"
        >
          {value.plan.slice(0, SEASONS).map((step, season) => {
            const isNow = season === value.season;
            const words = wordsOf(step);
            const name = "block min-h-11 text-balance lg:min-h-[75px]";
            return (
              <li
                key={step}
                aria-current={isNow ? "step" : undefined}
                style={{ "--i": season } as CSSProperties}
                className="ml-[calc(var(--i)*var(--in))] grid grid-cols-2 gap-x-[18px] gap-y-1 bg-[#12110e] pt-3.5 pr-5 pb-[18px] pl-3 text-[#f8e45c] min-[375px]:pl-5 lg:absolute lg:bottom-0 lg:left-[calc(var(--i)*100%/6)] lg:ml-0 lg:flex lg:min-h-[calc(250px+var(--i)*76px)] lg:w-[calc(100%/6+0.05%)] lg:flex-col lg:gap-2.5 lg:px-5 lg:pt-5 lg:pr-4 lg:pb-5 max-md:large-text:grid-cols-1 lg:large-text:static lg:large-text:ml-[calc(var(--i)*var(--in))] lg:large-text:min-h-0 lg:large-text:w-auto print:border-2 print:border-black print:bg-transparent print:text-black"
              >
                <div
                  className={`col-span-full min-w-0 text-[20px] leading-6 tracking-[-0.01em] wrap-anywhere md:text-[21px] md:leading-[25px] max-md:large-text:text-[16px] ${SANS}`}
                >
                  {season < value.taken ? (
                    <span className={name}>{keepWhole(words)}</span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        if (take(step))
                          wait.current?.focus({ preventScroll: true });
                      }}
                      className={`relative w-full cursor-pointer text-left underline decoration-[1.5px] underline-offset-4 hover:decoration-4 ${name} ${FOCUS}`}
                    >
                      {keepWhole(words)}
                      {refused?.step === step ? <Crossed /> : null}
                    </button>
                  )}
                </div>
                <span
                  className={`self-start justify-self-start py-0.5 text-[17px] leading-[22px] ${MONO} ${
                    isNow
                      ? "-ml-2 bg-[#f8e45c] px-2 text-[#12110e] print:ml-0 print:bg-transparent print:px-0"
                      : ""
                  }`}
                >
                  {labels.season} {season + 1}
                </span>
                <label className={CAPTION}>
                  {labels.check}
                  <input
                    value={value.checks[season]}
                    autoComplete="off"
                    onChange={({ target }) =>
                      stair.update((now) =>
                        writeCheck(now, season, target.value),
                      )
                    }
                    className={`block h-[34px] w-full large-text:h-auto rounded-none border-b-[1.5px] border-current bg-transparent ${FOCUS}`}
                  />
                </label>
              </li>
            );
          })}
        </ol>
      </div>
      <ZineGrid className="mt-5">
        <div className="flex flex-wrap items-center gap-3 lg:col-span-full">
          <figcaption className={`flex-[1_1_100px] ${CAPTION}`}>
            {children}
          </figcaption>
          <button
            type="button"
            onClick={() => {
              if (figure.current) printPart(figure.current);
            }}
            className={SOLID}
          >
            {labels.print}
          </button>
          <button
            type="button"
            onClick={() => {
              stair.clear();
              setOwn("");
              say("cleared");
            }}
            className={SOLID}
          >
            {labels.clear}
          </button>
        </div>
      </ZineGrid>
    </figure>
  );
}
