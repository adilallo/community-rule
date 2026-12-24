"use client";

import { memo } from "react";
import Button from "../../buttons/Button";
import { useMessages } from "../../../contexts/MessagesContext";
import { WORKSHOP_SIGNUP_ANCHOR_ID } from "../../../../lib/workshopSignup";

const DOT_CLASS: Record<string, string> = {
  teal: "bg-[var(--color-surface-invert-brand-teal)]",
  lime: "bg-[var(--color-surface-invert-brand-lime)]",
  lavender: "bg-[var(--color-surface-invert-brand-lavender)]",
  red: "bg-[var(--color-surface-invert-brand-red)]",
};

function WorkshopOverviewView({ className = "" }: { className?: string }) {
  const copy = useMessages().pages.workshops.overview;

  return (
    <section
      data-figma-node="24263-45235"
      className={`bg-[var(--color-surface-default-primary)] ${className}`}
    >
      <div className="page-container section-space">
        <div className="page-measure heading-gap flex flex-col items-center">
          <div className="flex flex-col gap-2 text-center">
            <h2 className="font-bricolage-grotesque text-x-small-display text-[var(--color-content-default-primary)] md:text-small-display lg:text-x-large-heading">
              {copy.title}
            </h2>
            <p className="text-x-small-paragraph text-[var(--color-content-default-tertiary)] md:text-small-paragraph lg:text-medium-paragraph">
              {copy.body}
            </p>
          </div>
          <ul className="grid w-full gap-4 md:grid-cols-2 md:gap-6">
            {copy.rooms.map((room) => (
              <li
                key={room.id}
                className="flex min-h-14 items-center gap-1.5 rounded-[var(--radius-300)] border border-[var(--color-border-default-secondary)] bg-[var(--color-surface-default-secondary)] px-3 py-4 md:gap-1 lg:min-h-[100px] lg:gap-4 lg:p-6"
              >
                <span
                  className={`m-[5px] size-3.5 shrink-0 rounded-full ${DOT_CLASS[room.color] ?? ""}`}
                  aria-hidden
                />
                <span className="text-small-label text-[var(--color-content-default-primary)] md:text-x-small-label lg:text-large-label">
                  {room.label}
                </span>
              </li>
            ))}
          </ul>
          <Button
            href={`#${WORKSHOP_SIGNUP_ANCHOR_ID}`}
            size="large"
            className="md:button-s lg:button-l"
          >
            {copy.button}
          </Button>
        </div>
      </div>
    </section>
  );
}

export default memo(WorkshopOverviewView);
