import messages from "../../../../messages/en/index";

const { name, values, questions } = messages.pages.howItWorks.sketch.sheet;

/** One entry per step: the pin's color and how tall the paper is before it is full. */
const STEPS = [
  {
    pin: "bg-[var(--color-surface-invert-brand-red)]",
    paper: "min-h-[160px] md:min-h-[276px]",
  },
  {
    pin: "bg-[var(--color-surface-invert-brand-kiwi)]",
    paper: "min-h-[276px]",
  },
  {
    pin: "bg-[var(--color-surface-invert-brand-lavender)]",
    paper: "min-h-[508px]",
  },
  {
    pin: "bg-[var(--color-surface-invert-brand-teal)]",
    paper: "min-h-[508px]",
  },
];

const BANDS = [
  "bg-[var(--color-surface-invert-brand-secondary)] text-[var(--color-content-invert-brand-secondary)]",
  "bg-[var(--color-surface-invert-brand-teal)] text-[var(--color-content-invert-brand-teal)]",
  "bg-[var(--color-surface-invert-brand-lavender)] text-[var(--color-content-invert-brand-lavender)]",
  "bg-[var(--color-surface-invert-brand-red)] text-[var(--color-content-invert-brand-red)]",
];

/**
 * Figma: "Sheet / Name", "Sheet / Values", "Sheet / Questions" and
 * "Sheet / Answers" (29115:553655). The first three are pictures with the one
 * sentence in `alt`, or screen readers would hear the same words four times.
 * Only the last one is real content, so its words can be reached there.
 * Chrome still exposes text inside `role="img"`, hence `aria-hidden`.
 */
export default function SketchSheet({
  step,
  alt,
}: {
  step: number;
  alt: string;
}) {
  const { pin, paper } = STEPS[step];
  const isFull = step === STEPS.length - 1;
  const hidden = isFull ? undefined : true;
  const Values = isFull ? "ul" : "div";
  const Value = isFull ? "li" : "p";
  const Questions = isFull ? "dl" : "div";
  const Question = isFull ? "dt" : "p";
  return (
    <div
      role={isFull ? "group" : "img"}
      aria-label={alt}
      className={`relative flex flex-col bg-[var(--color-surface-invert-brand-primary)] text-[var(--color-content-invert-primary)] lg2:min-h-[528px] ${paper}`}
    >
      <span
        className={`absolute top-[10px] left-1/2 size-3 -translate-x-1/2 rounded-full border border-[var(--color-content-invert-primary)] ${pin}`}
      />
      <div
        aria-hidden={hidden}
        className="flex flex-col gap-[var(--space-400)] px-[var(--space-500)] pt-[var(--space-800)] pb-[var(--space-400)]"
      >
        <p className="font-bricolage-grotesque text-medium-heading wrap-anywhere">
          {name.map((line) => (
            <span key={line} className="block">
              {line}
            </span>
          ))}
        </p>
        {step > 0 ? (
          <Values className="text-medium-label">
            {values.map((value) => (
              <Value key={value}>{value}</Value>
            ))}
          </Values>
        ) : null}
      </div>
      {step > 1 ? (
        <Questions aria-hidden={hidden} className="flex grow flex-col">
          {questions.map(({ question, answer }, index) => (
            <div
              key={question}
              className={`flex min-h-[68px] flex-col gap-[var(--space-100)] px-[var(--space-500)] py-[var(--space-300)] last:grow ${BANDS[index]}`}
            >
              <Question className="text-medium-label">{question}</Question>
              {isFull ? (
                <dd className="text-small-paragraph text-[var(--color-content-invert-primary)]">
                  {answer}
                </dd>
              ) : null}
            </div>
          ))}
        </Questions>
      ) : null}
    </div>
  );
}
