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
          className="page-measure ms-0 font-bricolage-grotesque text-heading-l text-[var(--color-content-default-primary)] md:text-heading-xxl"
        >
          {heading}
        </h2>
        <ul className="m-0 grid list-none grid-cols-1 gap-4 p-0 md:max-lg:auto-rows-fr md:grid-cols-2 md:gap-6">
          {cards.map((card) => (
            <li
              key={card.question}
              className={`flex flex-col gap-3 rounded-[var(--radius-300)] max-md:min-h-[184px] p-6 md:gap-4 md:rounded-[var(--radius-500)] lg:p-8 ${TONE_CLASS[card.tone]}`}
            >
              <h3 className="font-bricolage-grotesque text-display-xs text-[var(--color-content-invert-primary)]">
                {card.question}
              </h3>
              <p className="font-inter text-paragraph-s md:text-paragraph-m">
                {card.line}
              </p>
            </li>
          ))}
        </ul>
        <div className="flex flex-col gap-[22px] md:gap-6 lg2:page-cols lg2:items-baseline">
          <h2 className="page-measure ms-0 lg2:col-span-4 font-bricolage-grotesque text-heading-l text-[var(--color-content-default-primary)] md:text-heading-xxl">
            {wishHeading}
          </h2>
          <div className="page-measure ms-0 flex flex-col gap-[1lh] md:max-lg:max-w-[491px] lg2:col-span-8 lg2:max-w-[560px]">
            {wishParagraphs.map((paragraph) => (
              <p
                key={paragraph}
                className="font-inter text-paragraph-m text-[var(--color-content-default-secondary)] md:max-lg2:text-paragraph-l"
              >
                {paragraph}
              </p>
            ))}
          </div>
        </div>
        {stats.length > 0 ? (
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-2 md:gap-3 lg:max-w-[612px]">
              <h3 className="font-bricolage-grotesque text-display-s text-[var(--color-content-default-primary)]">
                {statsHeading}
              </h3>
              <p className="font-inter text-paragraph-s text-[var(--color-content-default-tertiary)] lg:text-paragraph-m">
                {statsSource}
              </p>
            </div>
            <dl className="m-0 flex flex-col md:grid md:grid-cols-3 md:gap-16 md:pt-10 lg:gap-6">
              {stats.map((stat) => (
                <div
                  key={stat.value}
                  className="flex flex-col gap-2.5 border-t border-[var(--color-border-default-secondary)] py-6 md:gap-4 md:border-t-0 md:py-0"
                >
                  <dt className="font-bricolage-grotesque text-display-s text-[var(--color-content-default-primary)] md:text-display-m lg:text-display-xl">
                    {stat.value}
                  </dt>
                  <dd className="m-0 font-inter text-paragraph-s text-[var(--color-content-default-secondary)] md:text-[#999999] lg:text-paragraph-m">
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
