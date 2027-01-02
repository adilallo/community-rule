const BAR_CLASS =
  "max-w-full shrink-0 bg-[var(--color-border-default-tertiary)] rounded-[var(--radius-200)]";

/** A fast answer comes before the shapes do. */
const WAIT_CLASS = "motion-fade [animation-delay:var(--motion-late)]";

/** Holds still after five seconds. */
const BREATH_CLASS =
  "animate-pulse [animation-duration:2500ms] [animation-iteration-count:2] motion-reduce:animate-none";

/** On what takes the place of the shapes. */
export const PROFILE_CONTENT_FADE_CLASS = "motion-fade";

/*
 * Each row is as tall as the line of text it stands for, so nothing moves when
 * the words arrive.
 */

type HeadingShapesProps = {
  /** With no Rule and no draft of one's own, the title stands alone. */
  hasText: boolean;
  /** The title that asks for a first Rule takes two lines on a phone. */
  isLongTitle: boolean;
};

export function ProfileHeadingShapes({
  hasText,
  isLongTitle,
}: HeadingShapesProps) {
  if (!hasText) {
    return (
      <div
        aria-hidden="true"
        data-testid="profile-shapes"
        className={WAIT_CLASS}
      >
        <div
          className={`flex h-[var(--text-medium-heading--line-height)] items-center md:h-[var(--text-x-large-heading--line-height)] ${BREATH_CLASS}`}
        >
          <div
            className={`h-6 md:h-8 ${isLongTitle ? "w-[280px] md:w-[480px]" : "w-[130px] md:w-[170px]"} ${BAR_CLASS}`}
          />
        </div>
        {isLongTitle ? (
          <div
            className={`flex h-[var(--text-medium-heading--line-height)] items-center md:hidden ${BREATH_CLASS}`}
          >
            <div className={`h-6 w-[160px] ${BAR_CLASS}`} />
          </div>
        ) : null}
      </div>
    );
  }
  return (
    <div
      aria-hidden="true"
      data-testid="profile-shapes"
      className={`flex flex-col gap-1 md:gap-2 lg:min-h-[98px] lg:justify-center ${WAIT_CLASS}`}
    >
      <div
        className={`flex h-[var(--text-medium-heading--line-height)] items-center md:h-[var(--text-x-large-heading--line-height)] ${BREATH_CLASS}`}
      >
        <div className={`h-6 w-[220px] md:h-8 md:w-[280px] ${BAR_CLASS}`} />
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

/** With this many, what comes after them is below the edge of a window 1440 tall. */
export const MOST_RULE_SHAPES = 4;

type RuleShapesProps = {
  count: number;
  /** The draft comes first. */
  hasDraft?: boolean;
  /** A Rule the person only belongs to has no row of links. */
  hasLinks?: boolean;
};

export function ProfileRuleShapes({
  count,
  hasDraft = false,
  hasLinks = true,
}: RuleShapesProps) {
  return (
    <div className="flex flex-col gap-4 md:gap-6">
      {Array.from({ length: Math.min(count, MOST_RULE_SHAPES) }, (_, index) => (
        <ProfileRuleShape
          key={index}
          links={
            !hasLinks ? "none" : hasDraft && index === 0 ? "draft" : "finished"
          }
        />
      ))}
    </div>
  );
}

/**
 * As wide as the real words: a finished Rule's links go under its label where
 * both do not fit one row.
 */
const LINKS_WIDTH_CLASS = {
  draft: "w-[140px]",
  finished: "w-[247px] md:w-[329px]",
};

function ProfileRuleShape({
  links,
}: {
  links: "none" | keyof typeof LINKS_WIDTH_CLASS;
}) {
  return (
    <div
      aria-hidden="true"
      data-testid="profile-shapes"
      className={`rule-m w-full bg-[var(--color-surface-default-secondary)] md:rule-l ${WAIT_CLASS}`}
    >
      <div className={`flex flex-col gap-[var(--rule-gap)] ${BREATH_CLASS}`}>
        <div className="flex items-center gap-[var(--rule-mark-space)] border-b border-transparent pb-[var(--rule-mark-space)]">
          <div className="size-[var(--rule-mark)] shrink-0 rounded-full bg-[var(--color-border-default-tertiary)]" />
          <div className="border-l border-transparent" />
          <div className="min-w-0 flex-1">
            <div className={`h-5 w-[220px] ${BAR_CLASS}`} />
          </div>
        </div>
        <div className="flex flex-col gap-[var(--rule-links-space)]">
          <div className="flex h-[var(--rule-text-line)] items-center">
            <div className={`h-3 w-[320px] ${BAR_CLASS}`} />
          </div>
          {links !== "none" ? (
            <div className="flex flex-wrap items-center justify-between gap-[var(--space-250)]">
              <div className={`h-4 w-[56px] ${BAR_CLASS}`} />
              <div
                className={`flex h-[14px] max-w-full items-center md:h-[18px] ${LINKS_WIDTH_CLASS[links]}`}
              >
                <div className={`h-3 w-full ${BAR_CLASS}`} />
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/** Each line with the widths at which the No Rules card's text has it. */
const NO_RULES_TEXT_LINES = [
  "flex w-full",
  "flex w-1/2 md:w-full",
  "flex w-full md:hidden lg:flex lg:w-1/2 lg2:hidden",
  "flex w-1/2 md:hidden",
];

/**
 * The same without the kit, by the width of the text itself: these are the
 * widths at which `emptyCardBodyWithoutKit` and `emptyCardBodyReturnWithoutKit`
 * take one line less, so they change with the words.
 */
const NO_KIT_TEXT_LINES = {
  first: [
    "flex w-full",
    "flex w-full @min-[268px]:w-1/2 @min-[531px]:hidden",
    "flex w-1/2 @min-[268px]:hidden",
  ],
  return: [
    "flex w-full",
    "flex w-full @min-[229px]:w-1/2 @min-[454px]:hidden",
    "flex w-1/2 @min-[229px]:hidden",
  ],
};

type NoRulesShapesProps = {
  /** Without the kit page the card says less and has no link to it. */
  hasKit: boolean;
  /** A person who deleted their last Rule reads a shorter text. */
  hadRule: boolean;
};

export function ProfileNoRulesShapes({ hasKit, hadRule }: NoRulesShapesProps) {
  const textLines = hasKit
    ? NO_RULES_TEXT_LINES
    : NO_KIT_TEXT_LINES[hadRule ? "return" : "first"];
  return (
    <div
      aria-hidden="true"
      data-testid="profile-shapes"
      className={`w-full rounded-[var(--radius-300)] border border-dashed border-[var(--color-border-default-secondary)] p-8 ${WAIT_CLASS}`}
    >
      <div className={`flex flex-col gap-4 ${BREATH_CLASS}`}>
        <div className="flex h-[var(--text-x-small-heading--line-height)] items-center">
          <div className={`h-4 w-[120px] ${BAR_CLASS}`} />
        </div>
        <div className="@container measure-medium w-full">
          {textLines.map((line) => (
            <div
              key={line}
              className={`h-[var(--text-medium-paragraph--line-height)] items-center ${line}`}
            >
              <div className={`h-3 w-full ${BAR_CLASS}`} />
            </div>
          ))}
        </div>
        {/* As wide as the real words, or the row wraps at other widths than theirs. */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 pt-2">
          <div className={`h-11 w-[117px] ${BAR_CLASS}`} />
          <div className="flex h-5 items-center">
            <div className={`h-3 w-[118px] ${BAR_CLASS}`} />
          </div>
          {hasKit ? (
            <div className="flex h-5 items-center">
              <div className={`h-3 w-[70px] ${BAR_CLASS}`} />
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

const OPTION_WIDTHS = [170, 210, 200, 124];

export function ProfileOptionShapes({
  isForNoRules,
}: {
  /** The No Rules card takes over the first option. */
  isForNoRules: boolean;
}) {
  return (
    <div
      aria-hidden="true"
      data-testid="profile-shapes"
      className={`border-t border-[var(--color-border-default-secondary)] ${WAIT_CLASS}`}
    >
      {OPTION_WIDTHS.slice(isForNoRules ? 1 : 0).map((width) => (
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
