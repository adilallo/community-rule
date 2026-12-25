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
 * "Sheet / Answers" (29115:553655). A picture of the paper, so screen readers
 * get the one sentence in `alt` instead of the same words four times.
 */
export default function SketchSheet({
  step,
  alt,
}: {
  step: number;
  alt: string;
}) {
  const { pin, paper } = STEPS[step];
  return (
    <div
      role="img"
      aria-label={alt}
      className={`relative flex flex-col bg-[var(--color-surface-invert-brand-primary)] text-[var(--color-content-invert-primary)] lg2:min-h-[528px] ${paper}`}
    >
      <span
        className={`absolute top-[10px] left-1/2 size-3 -translate-x-1/2 rounded-full border border-[var(--color-content-invert-primary)] ${pin}`}
      />
      <div className="flex flex-col gap-[var(--space-400)] px-[var(--space-500)] pt-[var(--space-800)] pb-[var(--space-400)]">
        <p className="font-bricolage-grotesque text-medium-heading">
          {name.map((line) => (
            <span key={line} className="block">
              {line}
            </span>
          ))}
        </p>
        {step > 0 ? (
          <div className="text-medium-label">
            {values.map((value) => (
              <p key={value}>{value}</p>
            ))}
          </div>
        ) : null}
      </div>
      {step > 1
        ? questions.map(({ question, answer }, index) => (
            <div
              key={question}
              className={`flex min-h-[68px] flex-col gap-[var(--space-100)] px-[var(--space-500)] py-[var(--space-300)] last:grow ${BANDS[index]}`}
            >
              <p className="text-medium-label">{question}</p>
              {step > 2 ? (
                <p className="text-small-paragraph text-[var(--color-content-invert-primary)]">
                  {answer}
                </p>
              ) : null}
            </div>
          ))
        : null}
    </div>
  );
}
