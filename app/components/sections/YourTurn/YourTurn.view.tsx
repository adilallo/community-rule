"use client";

import { Fragment, memo } from "react";
import Button from "../../buttons/Button";
import Link from "../../navigation/Link";
import type { YourTurnViewProps } from "./YourTurn.types";

const COLOR_BARS = [
  "bg-[var(--color-lavender-lavender200)]",
  "bg-[var(--color-surface-invert-brand-teal)]",
  "bg-[var(--color-surface-invert-brand-secondary)]",
  "bg-[var(--color-surface-invert-brand-red)]",
] as const;

/** One bar per word. They meet across the spaces, and enlarged text that wraps stays crossed out. */
const ART_BARS = [
  "bg-[var(--color-lavender-lavender200)]",
  "bg-[var(--color-surface-invert-brand-teal)]",
  "bg-[var(--color-surface-invert-brand-red)]",
] as const;
const ART_PANEL = "px-4 py-3 lg2:px-6 lg2:py-[18px]";

function YourTurnView({
  heading,
  body,
  createRule,
  facilitator,
  facilitatorHref,
  questionsLead,
  faq,
  faqHref,
  or,
  askOrganizer,
  artAlt,
  artCrossedOut,
  artAnswer,
  createRuleLink,
  onAskOrganizer,
}: YourTurnViewProps) {
  return (
    <section
      data-figma-node="24239:1397"
      className="border-b border-[var(--color-border-default-secondary)] section-charcoal [--section-surface:var(--color-surface-default-tertiary)]"
      aria-labelledby="about-your-turn-heading"
    >
      <div className="page-container section-space grid gap-10 md:grid-cols-[minmax(0,1fr)_minmax(312px,1fr)] md:items-center md:gap-6">
        <div className="flex min-w-0 flex-col gap-[30px] md:gap-8 lg:gap-12">
          <div className="flex flex-col gap-5 md:gap-6">
            <div
              className="flex h-1 w-[178px] gap-1.5 md:w-[216px] md:gap-2 lg:h-3 lg:w-[400px]"
              aria-hidden
            >
              {COLOR_BARS.map((bar) => (
                <span
                  key={bar}
                  className={`h-full flex-1 lg:rounded-[2px] ${bar}`}
                />
              ))}
            </div>
            <h2
              id="about-your-turn-heading"
              className="font-bricolage-grotesque text-heading-l text-[var(--color-content-default-primary)]"
            >
              {heading}
            </h2>
            <p className="font-inter text-paragraph-m text-[var(--color-content-default-secondary)]">
              {body}
            </p>
          </div>
          <div className="flex flex-col gap-3 md:flex-row md:flex-wrap md:gap-4">
            <Button
              buttonType="filled"
              palette="default"
              size="large"
              className="w-full md:w-auto"
              {...createRuleLink}
            >
              {createRule}
            </Button>
            <Button
              buttonType="outline"
              palette="default"
              size="large"
              className="w-full md:w-auto"
              href={facilitatorHref}
            >
              {facilitator}
            </Button>
          </div>
          <p className="font-inter text-paragraph-s text-[var(--color-content-default-secondary)] lg:[--link-line:20px] lg:[--link-text:14px]">
            {questionsLead}{" "}
            <Link
              href={faqHref}
              variant="paragraph"
              palette="inverse"
              type="primary"
            >
              {faq}
            </Link>{" "}
            {or}{" "}
            <Link
              variant="paragraph"
              palette="inverse"
              type="primary"
              onClick={onAskOrganizer}
            >
              {askOrganizer}
            </Link>
          </p>
        </div>
        {/* A contrast theme would drop the fills, and with them the bars that cross the words out. */}
        <div
          role="img"
          aria-label={artAlt}
          className="min-w-0 break-words font-bricolage-grotesque text-[30px] font-bold leading-[36px] tracking-[-0.03em] text-[var(--color-content-invert-primary)] forced-color-adjust-none min-[360px]:text-[36px] min-[360px]:leading-[42px] lg2:text-[64px] lg2:leading-[68px]"
        >
          <div
            aria-hidden
            className={`bg-[var(--color-gray-000)] ${ART_PANEL}`}
          >
            {artCrossedOut.map((line, index) => (
              <p key={line}>
                {line.split(" ").map((word) => (
                  <Fragment key={word}>
                    <span className="relative inline-block max-w-full">
                      {word}
                      <span
                        className={`absolute inset-x-[-5px] top-[0.62em] h-[5px] lg2:inset-x-[-8px] lg2:top-[0.5625em] lg2:h-[7px] ${ART_BARS[index]}`}
                      />
                    </span>{" "}
                  </Fragment>
                ))}
              </p>
            ))}
          </div>
          <p
            aria-hidden
            className={`bg-[var(--color-surface-invert-brand-secondary)] ${ART_PANEL}`}
          >
            {artAnswer}
          </p>
        </div>
      </div>
    </section>
  );
}

YourTurnView.displayName = "YourTurnView";

export default memo(YourTurnView);
