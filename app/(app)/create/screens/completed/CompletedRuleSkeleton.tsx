import messages from "../../../../../messages/en/createFlow";

/** See-through, so the shapes stand out the same on every Rule color. */
const SHAPE_CLASS = "bg-[var(--color-content-invert-primary)]/15";

const SECTIONS = [
  { name: 72, entries: [148, 112] },
  { name: 156, entries: [196] },
  { name: 124, entries: [132, 176] },
];

function Row({ className, width }: { className: string; width: number }) {
  return (
    <div className={`flex shrink-0 items-center ${className}`}>
      <div
        className={`h-1/2 max-w-full rounded-[var(--radius-200)] ${SHAPE_CLASS}`}
        style={{ width }}
      />
    </div>
  );
}

/**
 * Shapes where a finished Rule's logo, name, agreement box and sections will
 * be. The rows are as high as the lines of the real page.
 */
export function CompletedRuleSkeleton() {
  return (
    <>
      <p role="status" className="sr-only">
        {messages.create.reviewAndComplete.completed.loading}
      </p>
      <div
        aria-hidden="true"
        className="motion-late page-container flex flex-1 flex-col gap-[var(--space-1000)] py-[var(--space-800)] lg:grid lg:grid-cols-2 lg:gap-[var(--space-600)] lg:py-0 tall:lg:min-h-0 tall:lg:overflow-hidden"
      >
        <div className="title-column motion-breath flex min-w-0 shrink-0 flex-col gap-[var(--space-600)] lg:pt-[var(--space-800)]">
          <div className="flex flex-col gap-[var(--space-400)] lg:gap-[var(--space-600)]">
            <div
              className={`size-[72px] shrink-0 rounded-full ${SHAPE_CLASS}`}
            />
            <div className="flex flex-col gap-[var(--space-300)]">
              <Row className="h-9 md:h-11" width={300} />
              <div>
                <Row className="h-6 md:hidden" width={500} />
                <Row className="h-6" width={500} />
                <Row className="h-6" width={280} />
              </div>
            </div>
          </div>
          <div className="flex flex-col gap-[var(--space-400)] rounded-[var(--radius-200)] border border-[var(--color-content-invert-primary)]/15 p-[var(--space-500)]">
            <div className="flex flex-col gap-[var(--space-100)]">
              <Row className="h-5" width={120} />
              <div>
                <Row className="h-5 md:hidden" width={420} />
                <Row className="h-5 max-md:w-1/2" width={420} />
              </div>
            </div>
            <div
              className={`h-[30px] w-[170px] shrink-0 rounded-full ${SHAPE_CLASS}`}
            />
            <div>
              <Row className="h-5 md:hidden" width={480} />
              <Row className="h-5" width={480} />
              <Row className="h-5" width={220} />
            </div>
          </div>
        </div>
        <div className="motion-breath flex min-w-0 flex-col gap-[var(--space-1800)] lg:pt-[var(--space-800)] tall:lg:min-h-0">
          {SECTIONS.map(({ name, entries }) => (
            <div key={name} className="flex gap-[var(--space-300)]">
              <div className={`w-px shrink-0 ${SHAPE_CLASS}`} />
              <div className="flex min-w-0 flex-1 flex-col gap-[var(--space-400)]">
                <Row className="h-7" width={name} />
                <div className="flex flex-col gap-[var(--space-600)]">
                  {entries.map((width) => (
                    <div
                      key={width}
                      className="flex flex-col gap-[var(--space-200)]"
                    >
                      <Row className="h-5" width={width} />
                      <div>
                        <Row className="h-6" width={540} />
                        <Row className="h-6" width={510} />
                        <Row className="h-6" width={320} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
