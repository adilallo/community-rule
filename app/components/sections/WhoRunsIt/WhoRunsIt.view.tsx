"use client";

import { memo } from "react";
import Button from "../../buttons/Button";
import { useMessages } from "../../../contexts/MessagesContext";
import { WORKSHOP_SIGNUP_ANCHOR_ID } from "../../../../lib/workshopSignup";
import type { WhoRunsItProps } from "./WhoRunsIt.types";

function WhoRunsItView({
  className = "",
  title,
  buttonHref = `#${WORKSHOP_SIGNUP_ANCHOR_ID}`,
  people,
  isShapeLeft = false,
}: WhoRunsItProps) {
  const copy = useMessages().pages.workshops.whoRunsIt;

  return (
    <section
      data-figma-node="24265-50769"
      className={`bg-[var(--color-surface-default-primary)] ${className}`}
    >
      <div className="page-container section-space flex flex-col gap-12 md:gap-20 lg:grid lg:grid-cols-12 lg:items-start lg:gap-6">
        <div
          className={`relative ${isShapeLeft ? "-ms-[var(--page-margin)] self-start" : "-me-[var(--page-margin)] self-end"} aspect-square w-[233px] overflow-hidden md:w-[419px] lg:-ms-[var(--page-margin)] lg:me-0 lg:w-auto lg:max-w-[419px] lg:self-auto lg:col-span-5 lg2:col-span-4 bg-[var(--color-content-invert-brand-royal)]`}
          aria-hidden
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- decorative Figma mark */}
          <img
            src="/assets/marketing/workshops/who-runs-it-shape.svg"
            alt=""
            className="absolute inset-0 size-full rotate-90"
          />
          <div className="absolute inset-y-0 left-0 w-1/2 bg-[var(--color-surface-invert-brand-lime)]">
            {/* eslint-disable-next-line @next/next/no-img-element -- decorative Figma mark */}
            <img
              src="/assets/marketing/workshops/who-runs-it-mark.svg"
              alt=""
              className="size-full rotate-180"
            />
          </div>
        </div>
        <div className="flex min-w-0 flex-col gap-8 lg:col-span-7 lg2:col-span-8">
          <h2 className="section-title wrap-anywhere text-[var(--color-content-default-primary)]">
            {title ?? copy.title}
          </h2>
          <ul className="grid gap-16 md:grid-cols-2 lg:grid-cols-1 lg:gap-6 lg2:grid-cols-2">
            {(people ?? copy.people).map((person) => (
              <li key={person.id} className="group flex min-w-0 gap-4">
                <div className="min-w-0 flex-1">
                  <p className="mb-1 text-medium-label text-[var(--color-content-default-primary)]">
                    {person.name}
                  </p>
                  <p className="body-text text-[var(--color-content-default-secondary)]">
                    {person.bio}
                  </p>
                </div>
                {/* eslint-disable-next-line @next/next/no-img-element -- facilitator portrait from Figma */}
                <img
                  src={person.image}
                  alt={person.imageAlt}
                  width={84}
                  height={84}
                  className="size-[84px] shrink-0 rounded-full border-2 border-white/25 object-cover group-first:border-white/50"
                />
              </li>
            ))}
          </ul>
          <div className="border-t border-[var(--color-border-default-secondary)] pt-6">
            <Button
              href={buttonHref}
              size="large"
              className="max-w-full text-center max-md:whitespace-normal"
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
