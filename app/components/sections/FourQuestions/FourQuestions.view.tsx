"use client";

import { memo } from "react";
import type {
  FourQuestionTone,
  FourQuestionsViewProps,
} from "./FourQuestions.types";

const TONE_CLASS: Record<FourQuestionTone, string> = {
  yellow:
    "bg-[var(--color-surface-invert-brand-secondary)] text-[var(--color-content-invert-brand-secondary)]",
  teal: "bg-[var(--color-surface-invert-brand-teal)] text-[var(--color-content-invert-brand-teal)]",
  lavender:
    "bg-[var(--color-surface-invert-brand-lavender)] text-[var(--color-content-invert-brand-lavender)]",
  red: "bg-[var(--color-surface-invert-brand-red)] text-[var(--color-content-invert-brand-red)]",
};

function FourQuestionsView({
  heading,
  cards,
  wishHeading,
  wishParagraphs,
  statsHeading,
  statsSource,
  stats,
}: FourQuestionsViewProps) {
  return (
    <section
      data-figma-node="24230:852"
      className="border-b border-[var(--color-border-default-secondary)] bg-black"
      aria-labelledby="about-four-questions-heading"
    >
      <div className="page-container section-space flex flex-col gap-11 md:gap-14">
        <h2
          id="about-four-questions-heading"
          className="page-measure ms-0 section-title text-[var(--color-content-default-primary)]"
        >
          {heading}
        </h2>
        <ul className="m-0 grid list-none grid-cols-1 gap-4 p-0 md:max-lg:auto-rows-fr md:grid-cols-2 md:gap-6">
          {cards.map((card) => (
            <li
              key={card.question}
              className={`flex flex-col gap-3 rounded-[var(--radius-300)] max-md:min-h-[184px] p-6 md:gap-4 md:rounded-[var(--radius-500)] lg:p-8 ${TONE_CLASS[card.tone]}`}
            >
              <h3 className="part-title text-[var(--color-content-invert-primary)]">
                {card.question}
              </h3>
              <p className="body-text">{card.line}</p>
            </li>
          ))}
        </ul>
        <div className="flex flex-col gap-[22px] md:gap-6 lg2:page-cols lg2:items-baseline">
          <h2 className="page-measure ms-0 section-title text-[var(--color-content-default-primary)] lg2:col-span-4">
            {wishHeading}
          </h2>
          <div className="flex flex-col gap-[1lh] lg2:col-span-8">
            {wishParagraphs.map((paragraph) => (
              <p
                key={paragraph}
                className="body-text text-[var(--color-content-default-secondary)]"
              >
                {paragraph}
              </p>
            ))}
          </div>
        </div>
        {stats.length > 0 ? (
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-2 md:gap-3 lg:max-w-[612px]">
              <h3 className="part-title text-[var(--color-content-default-primary)]">
                {statsHeading}
              </h3>
              <p className="body-text text-[var(--color-content-default-tertiary)]">
                {statsSource}
              </p>
            </div>
            <dl className="m-0 flex flex-col md:grid md:grid-cols-3 md:gap-16 md:pt-10 lg:gap-6">
              {stats.map((stat) => (
                <div
                  key={stat.value}
                  className="flex flex-col gap-2.5 border-t border-[var(--color-border-default-secondary)] py-6 md:gap-4 md:border-t-0 md:py-0"
                >
                  <dt className="section-title text-[var(--color-content-default-primary)]">
                    {stat.value}
                  </dt>
                  <dd className="m-0 body-text text-[var(--color-content-default-secondary)] md:text-[#999999]">
                    {stat.line}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        ) : null}
      </div>
    </section>
  );
}

FourQuestionsView.displayName = "FourQuestionsView";

export default memo(FourQuestionsView);
