import messages from "../../../../../messages/en/index";
import { CreateFlowLockupCardStepShell } from "../../components/CreateFlowLockupCardStepShell";

const BAR_CLASS =
  "shrink-0 max-w-full bg-[var(--color-border-default-tertiary)] rounded-[var(--radius-200)]";

/**
 * Rows of template text, as wide as each bar; no width is the empty row. Each
 * layout has as many as a template usually fills there. A longer or shorter
 * text still moves the card below it by a row.
 */
const TEXT_ROWS = [
  { width: 490, className: "md:hidden" },
  { width: 508, className: "md:hidden" },
  { width: 524, className: "md:hidden" },
  { width: 490, className: "lg:hidden" },
  { width: 508 },
  { width: 524 },
  { width: 490 },
  { width: 260 },
  {},
  { width: 330 },
];

const SECTIONS = [
  { name: 65, chips: [80, 111, 95] },
  { name: 155, chips: [141, 129, 59] },
  { name: 124, chips: [205, 70] },
  { name: 163, chips: [146, 179, 132] },
  { name: 210, chips: [102, 74] },
];

/**
 * Gray shapes where a template's name, words and card will be. The rows and the
 * `rule-*` values are those of the real page, so nothing moves when it arrives.
 */
export function TemplateReviewSkeleton() {
  return (
    <CreateFlowLockupCardStepShell
      lockup={
        <>
          <p role="status" className="sr-only">
            {messages.create.templateReview.loading}
          </p>
          <div
            aria-hidden="true"
            className="motion-late flex flex-col gap-[var(--space-200)] pb-[var(--space-300)]"
          >
            <div className="motion-pulse flex h-9 items-center md:h-11">
              <div className={`h-7 w-[260px] ${BAR_CLASS}`} />
            </div>
            <div className="motion-pulse">
              {TEXT_ROWS.map(({ width, className = "" }, index) => (
                <div
                  key={index}
                  className={`flex h-6 items-center ${className}`}
                >
                  {width ? (
                    <div className={`h-3 ${BAR_CLASS}`} style={{ width }} />
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        </>
      }
    >
      <div
        aria-hidden="true"
        data-expanded
        className="motion-late rule-m w-full bg-[var(--color-surface-default-secondary)] outline-1 -outline-offset-1 outline-[var(--color-border-default-secondary)] outline-solid md:rule-l"
      >
        <div className="motion-pulse flex flex-col gap-[var(--rule-gap)]">
          <div className="flex items-center gap-[var(--rule-mark-space)] border-b border-[var(--color-border-default-tertiary)] pb-[var(--rule-mark-space)]">
            <div className="size-[var(--rule-mark)] shrink-0 rounded-full bg-[var(--color-border-default-tertiary)]" />
            <div className="h-[var(--rule-mark)] border-l border-[var(--color-border-default-tertiary)]" />
            <div className="flex min-w-0 flex-1 flex-col justify-center gap-[var(--rule-tag-gap)]">
              <div className="flex h-[var(--rule-title-line)] items-center">
                <div
                  className={`h-[18px] w-[180px] md:h-[22px] ${BAR_CLASS}`}
                />
              </div>
              <div className="flex h-5 items-center">
                <div className={`h-2.5 w-[134px] ${BAR_CLASS}`} />
              </div>
            </div>
          </div>
          <div className="flex flex-col gap-[var(--rule-section-gap)]">
            {SECTIONS.map(({ name, chips }) => (
              <div key={name} className="flex flex-col gap-[var(--space-200)]">
                <div className="flex h-[var(--rule-section-line)] items-center">
                  <div className={`h-4 ${BAR_CLASS}`} style={{ width: name }} />
                </div>
                <div className="flex flex-wrap gap-[var(--space-200)]">
                  {chips.map((width) => (
                    <div
                      key={width}
                      className="h-[30px] rounded-full bg-[var(--color-border-default-tertiary)]"
                      style={{ width }}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="border-t border-[var(--color-border-default-tertiary)] pt-[var(--rule-edge-space)]">
            {[504, 230].map((width) => (
              <div
                key={width}
                className="flex h-[var(--rule-text-line)] items-center"
              >
                <div className={`h-3 ${BAR_CLASS}`} style={{ width }} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </CreateFlowLockupCardStepShell>
  );
}
