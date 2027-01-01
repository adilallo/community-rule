"use client";

import { Suspense, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import PrefetchAfterLoad from "../../components/navigation/PrefetchAfterLoad";
import { GovernanceTemplateGrid } from "../../components/sections/GovernanceTemplateGrid";
import type { TemplateGridCardEntry } from "../../../lib/templates/templateGridPresentation";
import { buildTemplateReviewHref } from "../../(app)/create/utils/flowSteps";
import { rememberTemplateReviewBackFromPath } from "../../../lib/create/templateReviewBackTarget";
import { useTranslation } from "../../contexts/MessagesContext";

export interface TemplatesPageClientProps {
  initialGridEntries: TemplateGridCardEntry[];
}

/**
 * Full templates index — Figma 22142-898446 (title, intro, 2-col card grid).
 * `initialGridEntries` is computed on the server to avoid a client-side loading flash.
 */
export default function TemplatesPageClient({
  initialGridEntries,
}: TemplatesPageClientProps) {
  const t = useTranslation("pages.templates");

  return (
    <div className="w-full bg-black text-[var(--color-content-default-primary,white)]">
      <div className="page-container pt-[var(--space-200)] pb-[var(--space-200)] lg:py-0">
        <header className="flex flex-col gap-[var(--space-200)] py-[var(--space-300)]">
          <h1 className="page-title text-[var(--color-content-default-primary)]">
            {t("title")}
          </h1>
          <p className="body-text text-[var(--color-content-default-tertiary)]">
            {t("subtitle")}
          </p>
        </header>
        <div className="mt-[var(--space-300)] md:mt-[var(--space-500)] lg:mt-[36px]">
          {/* Suspense boundary required by `useSearchParams` below
              (Next.js 15+ static-generation contract). */}
          <Suspense
            fallback={
              <TemplatesGrid entries={initialGridEntries} fromFlow={false} />
            }
          >
            <TemplatesGridWithSearchParams
              initialGridEntries={initialGridEntries}
            />
          </Suspense>
        </div>
      </div>
    </div>
  );
}

/**
 * - `fromFlow=1` — in-wizard catalog; community answers stay until apply.
 * Templates carry no recommendation; the grid stays in curated order.
 */
function TemplatesGridWithSearchParams({
  initialGridEntries,
}: {
  initialGridEntries: TemplateGridCardEntry[];
}) {
  const searchParams = useSearchParams();
  const fromFlow = searchParams.get("fromFlow") === "1";
  return <TemplatesGrid entries={initialGridEntries} fromFlow={fromFlow} />;
}

function TemplatesGrid({
  entries,
  fromFlow,
}: {
  entries: TemplateGridCardEntry[];
  fromFlow: boolean;
}) {
  useEffect(() => {
    rememberTemplateReviewBackFromPath("/templates");
  }, []);

  const hrefForTemplate = (slug: string) =>
    buildTemplateReviewHref(slug, { fromCreateWizard: fromFlow });
  const firstEntry = entries[0];

  return (
    <>
      <GovernanceTemplateGrid
        entries={entries}
        titleAs="h2"
        prefetchOnReach
        className="max-md:gap-[var(--space-200)]"
        hrefForTemplate={hrefForTemplate}
        onTemplateClick={() => {
          rememberTemplateReviewBackFromPath("/templates");
        }}
      />
      {firstEntry ? (
        <PrefetchAfterLoad href={hrefForTemplate(firstEntry.slug)} />
      ) : null}
    </>
  );
}
