"use client";

import { memo } from "react";
import { SentenceWithList } from "../../type/SentenceWithList";
import type {
  FourQuestionTone,
  FourQuestionsViewProps,
  QuestionPartProps,
} from "./FourQuestions.types";

const TONE_CLASS: Record<FourQuestionTone, string> = {
  yellow: "bg-[var(--color-surface-invert-brand-secondary)]",
  teal: "bg-[var(--color-surface-invert-brand-teal)]",
  lavender: "bg-[var(--color-surface-invert-brand-lavender)]",
  red: "bg-[var(--color-surface-invert-brand-red)]",
};

/** Four across is too narrow for a question on one line, so it breaks after its first part. */
function QuestionPart({ part, index, last }: QuestionPartProps) {
  if (index === 0) return <span className="lg:block">{part} </span>;
  if (index === last)
    return <span className="max-md:inline-block">{part}</span>;
  return `${part} `;
}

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
      <div className="page-container section-space flex flex-col gap-10 md:gap-16 lg:gap-20">
        <div className="flex flex-col heading-gap">
          <h2
            id="about-four-questions-heading"
            className="page-measure ms-0 section-title text-balance text-[var(--color-content-default-primary)]"
          >
            {heading}
          </h2>
          <ul className="m-0 grid list-none grid-cols-1 overflow-hidden rounded-[var(--radius-300)] p-0 md:grid-cols-2 md:rounded-[var(--radius-500)] lg:grid-cols-4">
            {cards.map((card) => (
              <li
                key={card.tone}
                className={`flex flex-col gap-3 p-6 text-[var(--color-content-invert-primary)] lg:py-8 ${TONE_CLASS[card.tone]}`}
              >
                <h3 className="part-title md:max-lg:text-balance">
                  {card.question.map((part, index) => (
                    <QuestionPart
                      key={part}
                      part={part}
                      index={index}
                      last={card.question.length - 1}
                    />
                  ))}
                </h3>
                <p className="body-text">
                  <SentenceWithList text={card.line} />
                </p>
              </li>
            ))}
          </ul>
        </div>
        {stats.length > 0 ? (
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-2 md:gap-3">
              <h3 className="part-title text-[var(--color-content-default-primary)]">
                {statsHeading}
              </h3>
              <p className="body-text text-[var(--color-content-default-secondary)]">
                {statsSource}
              </p>
            </div>
            <dl className="m-0 flex flex-col md:grid md:grid-cols-3 md:gap-6 md:pt-6">
              {stats.map((stat) => (
                <div
                  key={stat.value}
                  className="flex flex-col gap-2.5 border-t border-[var(--color-border-default-secondary)] py-6 md:gap-4 md:border-t-0 md:py-0"
                >
                  <dt className="section-title text-[var(--color-content-default-primary)]">
                    {stat.value}
                  </dt>
                  <dd className="m-0 body-text text-[var(--color-content-default-secondary)]">
                    {stat.line}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        ) : null}
        <div className="flex flex-col gap-6 lg:flex-row lg:items-baseline">
          <h2 className="page-measure ms-0 section-title text-balance text-[var(--color-content-default-primary)] lg:w-[368px] lg:shrink-0">
            {wishHeading}
          </h2>
          <div className="flex flex-col gap-[1lh]">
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
      </div>
    </section>
  );
}

FourQuestionsView.displayName = "FourQuestionsView";

export default memo(FourQuestionsView);
