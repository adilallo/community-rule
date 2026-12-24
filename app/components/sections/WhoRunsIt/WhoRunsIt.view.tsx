"use client";

import { memo } from "react";
import Button from "../../buttons/Button";
import { useMessages } from "../../../contexts/MessagesContext";
import { WORKSHOP_SIGNUP_ANCHOR_ID } from "../../../../lib/workshopSignup";

function WhoRunsItView({ className = "" }: { className?: string }) {
  const copy = useMessages().pages.workshops.whoRunsIt;

  return (
    <section
      data-figma-node="24265-50769"
      className={`bg-[var(--color-surface-default-primary)] ${className}`}
    >
      <div className="page-container section-space flex flex-col gap-12 md:gap-20 lg:grid lg:grid-cols-12 lg:items-start lg:gap-6">
        <div
          className="relative -me-[var(--page-margin)] aspect-square w-[233px] self-end overflow-hidden md:w-[419px] lg:-ms-[var(--page-margin)] lg:me-0 lg:w-auto lg:max-w-[419px] lg:self-auto lg:col-span-5 lg2:col-span-4 bg-[var(--color-content-invert-brand-royal)]"
          aria-hidden
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- decorative Figma mark */}
          <img
            src="/assets/marketing/workshops/who-runs-it-shape.svg"
            alt=""
            className="absolute inset-0 size-full object-cover"
          />
          <div className="absolute bottom-0 left-0 h-1/2 w-full overflow-hidden bg-[var(--color-surface-invert-brand-lime)]">
            {/* eslint-disable-next-line @next/next/no-img-element -- decorative Figma mark */}
            <img
              src="/assets/marketing/workshops/who-runs-it-mark.svg"
              alt=""
              className="size-full object-cover object-left"
            />
          </div>
        </div>
        <div className="flex min-w-0 flex-col gap-8 lg:col-span-7 lg2:col-span-8">
          <h2 className="font-bricolage-grotesque text-x-large-heading text-[var(--color-content-default-primary)]">
            {copy.title}
          </h2>
          <ul className="grid gap-16 md:grid-cols-2 lg:grid-cols-1 lg:gap-6 lg2:grid-cols-2">
            {copy.people.map((person) => (
              <li key={person.id} className="flex min-w-0 gap-4">
                <div className="min-w-0 flex-1">
                  <p className="text-medium-paragraph font-bold text-[var(--color-content-default-primary)]">
                    {person.name}
                  </p>
                  <p className="text-small-paragraph text-[var(--color-content-default-secondary)]">
                    {person.bio}
                  </p>
                </div>
                {/* eslint-disable-next-line @next/next/no-img-element -- facilitator portrait from Figma */}
                <img
                  src={person.image}
                  alt={person.imageAlt}
                  width={84}
                  height={84}
                  className="size-[84px] shrink-0 rounded-full border-2 border-white/40 object-cover"
                />
              </li>
            ))}
          </ul>
          <div className="border-t border-[var(--color-border-default-secondary)] pt-6">
            <Button
              href={`#${WORKSHOP_SIGNUP_ANCHOR_ID}`}
              size="large"
              className="md:button-m lg:button-l"
            >
              {copy.button}
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}

export default memo(WhoRunsItView);
