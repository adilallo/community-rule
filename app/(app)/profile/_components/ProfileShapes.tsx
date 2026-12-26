const BAR_CLASS =
  "max-w-full shrink-0 bg-[var(--color-border-default-tertiary)] rounded-[var(--radius-200)]";

/** A fast answer comes before the shapes do. */
const WAIT_CLASS =
  "transition-opacity delay-200 duration-150 starting:opacity-0 motion-reduce:duration-0";

/** Holds still after five seconds. */
const BREATH_CLASS =
  "animate-pulse [animation-duration:2500ms] [animation-iteration-count:2] motion-reduce:animate-none";

/** On what takes the place of the shapes. */
export const PROFILE_CONTENT_FADE_CLASS =
  "transition-opacity duration-150 starting:opacity-0 motion-reduce:transition-none";

/*
 * Each row is as tall as the line of text it stands for, so nothing moves when
 * the words arrive.
 */

export function ProfileHeadingShapes() {
  return (
    <div
      aria-hidden="true"
      data-testid="profile-shapes"
      className={`flex flex-col gap-1 lg:min-h-[98px] lg:justify-center lg:gap-[var(--space-200)] ${WAIT_CLASS}`}
    >
      <div
        className={`flex h-[var(--text-x-small-heading--line-height)] items-center md:h-[var(--text-medium-heading--line-height)] lg:h-[var(--text-x-large-heading--line-height)] ${BREATH_CLASS}`}
      >
        <div
          className={`h-5 w-[170px] md:h-6 md:w-[220px] lg:h-8 lg:w-[280px] ${BAR_CLASS}`}
        />
      </div>
      <div
        className={`flex h-[var(--text-small-paragraph--line-height)] items-center md:h-[var(--text-medium-paragraph--line-height)] ${BREATH_CLASS}`}
      >
        <div className={`h-3 w-[300px] md:w-[350px] ${BAR_CLASS}`} />
      </div>
    </div>
  );
}

export function ProfileSectionHeadingShape() {
  return (
    <div
      aria-hidden="true"
      data-testid="profile-shapes"
      className={`flex h-[var(--text-x-small-heading--line-height)] items-center ${WAIT_CLASS}`}
    >
      <div className={`h-4 w-[110px] ${BAR_CLASS} ${BREATH_CLASS}`} />
    </div>
  );
}

export function ProfileRuleShapes() {
  return (
    <div
      aria-hidden="true"
      data-testid="profile-shapes"
      className={`rule-m w-full bg-[var(--color-surface-default-secondary)] md:rule-l ${WAIT_CLASS}`}
    >
      <div className={`flex flex-col gap-[var(--rule-gap)] ${BREATH_CLASS}`}>
        <div className="flex min-h-[var(--rule-header)] items-stretch border-b border-transparent">
          <div className="flex shrink-0 items-center p-[var(--rule-mark-pad)]">
            <div className="size-[var(--rule-mark)] rounded-full bg-[var(--color-border-default-tertiary)]" />
          </div>
          <div className="flex min-w-0 flex-1 items-center border-l border-transparent p-[var(--rule-title-pad)]">
            <div className={`h-5 w-[220px] md:h-7 ${BAR_CLASS}`} />
          </div>
        </div>
        <div className="flex flex-col gap-[var(--rule-links-space)]">
          <div className="flex h-[var(--rule-text-line)] items-center">
            <div className={`h-3 w-[320px] ${BAR_CLASS}`} />
          </div>
          <div className="flex h-[17px] items-center justify-between md:h-[18px]">
            <div className={`h-4 w-[60px] ${BAR_CLASS}`} />
            <div className={`h-3 w-[140px] ${BAR_CLASS}`} />
          </div>
        </div>
      </div>
    </div>
  );
}

const OPTION_WIDTHS = [96, 170, 210, 200, 124];

export function ProfileOptionShapes() {
  return (
    <div
      aria-hidden="true"
      data-testid="profile-shapes"
      className={`border-t border-[var(--color-border-default-secondary)] ${WAIT_CLASS}`}
    >
      {OPTION_WIDTHS.map((width) => (
        <div
          key={width}
          className="flex min-h-[65px] items-center gap-[var(--space-300)] border-b border-[var(--color-border-default-secondary)]"
        >
          <div className={`ml-1 size-6 ${BAR_CLASS} ${BREATH_CLASS}`} />
          <div
            className={`h-3.5 ${BAR_CLASS} ${BREATH_CLASS}`}
            style={{ width }}
          />
        </div>
      ))}
    </div>
  );
}
