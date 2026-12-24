import type { ProportionBarViewProps } from "./ProportionBar.types";

/** Steps in each part of the flow, which is how far each `X-N` fills. */
const PARTS_PER_SEGMENT = [8, 5, 2] as const;

const SEGMENT_CORNERS = [
  "rounded-l-[var(--radius-full)]",
  "",
  "rounded-r-[var(--radius-full)]",
] as const;

export function ProportionBarView({
  progress,
  className,
}: ProportionBarViewProps) {
  const [segment, parts] = progress.split("-").map(Number);
  const partsInSegment = PARTS_PER_SEGMENT[segment - 1];
  const maxProgress = PARTS_PER_SEGMENT.length;
  const totalProgress = segment - 1 + parts / partsInSegment;
  const progressPercentage = Math.round((totalProgress / maxProgress) * 100);
  const ariaLabelText =
    totalProgress >= maxProgress
      ? "Progress: Complete (100%)"
      : `Progress: ${segment} ${segment === 1 ? "segment" : "segments"}, ${parts} of ${partsInSegment} parts filled (${progressPercentage}%)`;

  return (
    <div
      className={`flex h-[8px] w-full gap-[var(--space-200)] ${className}`}
      role="progressbar"
      aria-valuenow={totalProgress}
      aria-valuemin={0}
      aria-valuemax={maxProgress}
      aria-label={ariaLabelText}
      data-figma-node="17790-19708"
    >
      {PARTS_PER_SEGMENT.map((_, index) => {
        const fill = Math.min(Math.max(totalProgress - index, 0), 1);
        return (
          <div
            key={index}
            className={`h-full flex-1 overflow-hidden bg-[var(--color-surface-default-tertiary)] outline outline-1 -outline-offset-1 outline-transparent ${SEGMENT_CORNERS[index]}`}
          >
            {fill > 0 ? (
              <div
                className="h-full bg-[var(--color-content-default-brand-primary)] forced-colors:forced-selected"
                style={{ width: `${fill * 100}%` }}
              />
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
