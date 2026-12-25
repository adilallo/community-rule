import type { ReactNode } from "react";
import Button from "../../../components/buttons/Button";
import CreateRuleButton from "../../../components/buttons/CreateRuleButton";
import messages from "../../../../messages/en/index";
import {
  getAssetPath,
  howItWorksPicturePath,
} from "../../../../lib/assetUtils";
import { isPageEnabled } from "../../../../lib/pageSwitches";
import { HOW_IT_WORKS_SIX_THINGS_ID } from "../../../../lib/sharePaths";
import { TEXT_LINK_CLASS } from "./textLink";

const { sketch, talk, agree, links } = messages.pages.howItWorks;

const ACTIONS_CLASS =
  "flex flex-col items-start gap-[var(--space-400)] text-medium-paragraph md:flex-row md:items-center md:gap-[var(--space-600)]";

function StepSection({
  step,
  node,
  children,
}: {
  step: { number: string; title: string; lead: string };
  node: string;
  children: ReactNode;
}) {
  const headingId = `step-${step.number}`;
  return (
    <section
      data-figma-node={node}
      aria-labelledby={headingId}
      className="page-container section-space heading-gap flex flex-col text-[var(--color-content-default-primary)]"
    >
      <div className="flex flex-col gap-[var(--space-300)] md:gap-[var(--space-400)]">
        <h2
          id={headingId}
          className="flex gap-[var(--space-300)] md:gap-[var(--space-400)] font-bricolage-grotesque text-large-heading md:text-xx-large-heading"
        >
          <span className="text-[var(--color-content-default-brand-primary)]">
            {step.number}
          </span>{" "}
          <span>{step.title}</span>
        </h2>
        <p className="text-large-paragraph md:max-w-[620px] md:text-x-large-paragraph lg:max-w-[743px] lg2:max-w-[760px]">
          {step.lead}
        </p>
      </div>
      {children}
    </section>
  );
}

/**
 * Figma: "Section / 1 Sketch it" (27491:530978).
 */
export function SketchStep() {
  return (
    <StepSection step={sketch} node="27491:530978">
      <ul className="grid gap-[var(--space-400)] md:grid-cols-2 md:gap-[var(--space-600)]">
        {sketch.stops.map(({ title, body, picture }) => {
          const src = getAssetPath(howItWorksPicturePath(picture.slug));
          const srcLarge = getAssetPath(
            howItWorksPicturePath(`${picture.slug}-2x`),
          );
          return (
            <li
              key={title}
              className="overflow-hidden rounded-[var(--radius-500)] bg-[var(--color-surface-default-secondary)]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={src}
                srcSet={`${src} 564w, ${srcLarge} 1128w`}
                sizes="(min-width: 1440px) 644px, (min-width: 1280px) 50vw, (min-width: 1024px) 613px, 500px"
                alt={picture.alt}
                width={564}
                height={280}
                loading="lazy"
                className="h-[248px] w-full object-cover object-left-top lg:h-[304px] lg2:h-auto"
              />
              <div className="flex flex-col gap-[var(--space-200)] px-[var(--space-500)] pt-[var(--space-500)] pb-[var(--space-600)] lg:px-[var(--space-800)] lg:pt-[var(--space-600)] lg:pb-[var(--space-800)]">
                <h3 className="font-bricolage-grotesque text-x-small-heading lg:text-small-heading">
                  {title}
                </h3>
                <p className="text-medium-paragraph lg:text-large-paragraph text-[var(--color-content-default-secondary)]">
                  {body}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
      <div className={ACTIONS_CLASS}>
        <CreateRuleButton href={links.createRule.href} size="large">
          {links.createRule.text}
        </CreateRuleButton>
        <a href={`#${HOW_IT_WORKS_SIX_THINGS_ID}`} className={TEXT_LINK_CLASS}>
          {sketch.settleFirst}
        </a>
        <p>{sketch.privacy}</p>
      </div>
    </StepSection>
  );
}

/**
 * Figma: "Section / 2 Talk it through" (27491:531116).
 */
export function TalkStep() {
  const hasKit = isPageEnabled("kit");
  return (
    <StepSection
      step={hasKit ? talk : { ...talk, lead: talk.leadWithoutKit }}
      node="27491:531116"
    >
      <ul>
        {talk.meetings.map(({ time, title, body }) => (
          <li
            key={title}
            className="page-cols items-start gap-y-[var(--space-200)] border-t border-[var(--color-border-default-tertiary)] py-[var(--space-500)] md:items-baseline md:py-[var(--space-800)] lg:max-lg2:grid-cols-[270px_270px_1fr]"
          >
            <div className="col-span-full flex flex-col gap-[var(--space-200)] md:col-span-3 md:gap-[var(--space-100)] lg:contents">
              <p className="text-medium-label text-[var(--color-content-default-brand-primary)] md:font-bricolage-grotesque md:text-x-small-display lg2:col-span-3 lg2:text-small-display">
                {time}
              </p>
              <h3 className="font-bricolage-grotesque text-x-small-heading md:text-small-heading lg2:col-span-3">
                {title}
              </h3>
            </div>
            <p className="col-span-full text-medium-paragraph text-[var(--color-content-default-secondary)] md:col-span-5 md:text-large-paragraph lg:col-span-1 lg2:col-span-6">
              {body}
            </p>
          </li>
        ))}
      </ul>
      {hasKit ? (
        <div className={ACTIONS_CLASS}>
          <Button href={links.kit.href} size="large">
            {links.kit.text}
          </Button>
          <p>{talk.kit}</p>
        </div>
      ) : null}
    </StepSection>
  );
}

/**
 * Figma: "Section / 3 Agree on it" (27491:531138).
 */
export function AgreeStep() {
  return (
    <StepSection step={agree} node="27491:531138">
      <div className="flex flex-col gap-[var(--space-600)] md:gap-[var(--space-800)]">
        <h3 className="font-bricolage-grotesque text-x-small-heading md:text-small-heading">
          {agree.after.title}
        </h3>
        <ul className="page-cols gap-y-[var(--space-400)] md:gap-y-[var(--space-600)]">
          {agree.after.steps.map(({ title, body }) => (
            <li
              key={title}
              className="col-span-4 flex flex-col gap-[var(--space-150)] border-t border-[var(--color-border-default-tertiary)] pt-[var(--space-400)] md:gap-[var(--space-300)] md:pt-[var(--space-500)] lg:col-span-3"
            >
              <h4 className="text-large-label lg:max-lg2:text-medium-label">
                {title}
              </h4>
              <p className="text-medium-paragraph text-[var(--color-content-default-secondary)]">
                {body}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </StepSection>
  );
}
