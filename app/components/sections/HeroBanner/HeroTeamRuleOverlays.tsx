"use client";

import { useId, useRef } from "react";
import CommunityRule from "../../type/CommunityRule";
import type { CommunityRuleSection } from "../../type/CommunityRule";
import ModalHeader from "../../modals/ModalHeader";
import { CreateModalFrameView } from "../../modals/Create/CreateModalFrame.view";
import { useCreateModalA11y } from "../../modals/Create/useCreateModalA11y";
import { useTranslation } from "../../../contexts/MessagesContext";

export type TeamRulePartOverlayModel = {
  part: string;
  title: string;
  body: string;
  pullsAgainst?: string;
  signals?: string;
};

export function TeamRulePartOverlay({
  part,
  onClose,
}: {
  part: TeamRulePartOverlayModel | null;
  onClose: () => void;
}) {
  const t = useTranslation("heroBanner");
  const overlayRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const isOpen = part !== null;
  useCreateModalA11y(isOpen, onClose, dialogRef);
  if (!part) return null;

  const showPulls = Boolean(part.pullsAgainst?.trim());
  const showSignals = Boolean(part.signals?.trim());

  return (
    <CreateModalFrameView
      isOpen
      onOverlayClick={onClose}
      backdropVariant="blurredYellow"
      className="bg-[var(--color-surface-default-primary)]"
      ariaLabelledBy={titleId}
      overlayRef={overlayRef}
      dialogRef={dialogRef}
    >
      <ModalHeader
        onClose={onClose}
        showMoreOptionsButton={false}
        closeButtonAriaLabel={t("partOverlayClose")}
      />
      <div className="flex flex-col gap-5 overflow-y-auto px-6 pb-8 pt-5">
        <div className="flex flex-col gap-1.5">
          <p className="text-xx-small-label font-medium uppercase tracking-[0.02em] text-[var(--color-content-default-tertiary)]">
            {part.part}
          </p>
          <h2
            id={titleId}
            className="font-bricolage-grotesque text-medium-heading text-[var(--color-content-default-primary)]"
          >
            {part.title}
          </h2>
          {showPulls ? (
            <p className="text-small-paragraph text-[var(--color-content-default-tertiary)]">
              {part.pullsAgainst}
            </p>
          ) : null}
        </div>
        <p className="text-medium-paragraph text-[var(--color-content-default-primary)]">
          {part.body}
        </p>
        {showSignals ? (
          <div className="flex flex-col gap-1.5 border-t border-[var(--color-border-default-secondary)] pt-4">
            <p className="text-small-label font-medium text-[var(--color-content-default-primary)]">
              {t("whenItSlips")}
            </p>
            <p className="text-small-paragraph text-[var(--color-content-default-tertiary)]">
              {part.signals}
            </p>
          </div>
        ) : null}
      </div>
    </CreateModalFrameView>
  );
}

export function TeamRuleFullOverlay({
  open,
  title,
  description,
  sections,
  onClose,
}: {
  open: boolean;
  title: string;
  description: string;
  sections: CommunityRuleSection[];
  onClose: () => void;
}) {
  const t = useTranslation("heroBanner");
  const titleId = useId();
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[9998] overflow-y-auto bg-[var(--color-surface-invert-brand-primary)]"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div className="mx-auto flex min-h-[100dvh] w-full max-w-[1200px] flex-col gap-[var(--space-1200)] px-5 py-[var(--space-1200)] md:px-12 md:py-[var(--space-1800)]">
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            aria-label={t("backToHome")}
            className="rounded-full border border-[var(--color-border-invert-primary)] px-[var(--space-400)] py-[var(--space-150)] text-small-label text-[var(--color-content-invert-primary)]"
          >
            <span className="md:hidden">{t("back")}</span>
            <span className="hidden md:inline">{t("backToHome")}</span>
          </button>
        </div>
        <div className="flex flex-col gap-[var(--space-600)]">
          <h1
            id={titleId}
            className="font-bricolage-grotesque text-large-heading text-[var(--color-content-invert-primary)]"
          >
            {title}
          </h1>
          {description.trim().length > 0 ? (
            <p className="max-w-[560px] text-medium-paragraph text-[var(--color-content-invert-primary)]">
              {description}
            </p>
          ) : null}
        </div>
        <CommunityRule
          sections={sections}
          cardAccentColor="var(--color-surface-invert-brand-primary)"
        />
      </div>
    </div>
  );
}
