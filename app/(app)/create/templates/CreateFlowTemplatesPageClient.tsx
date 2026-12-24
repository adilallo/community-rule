"use client";

import { GovernanceTemplateGrid } from "../../../components/sections/GovernanceTemplateGrid";
import type { TemplateGridCardEntry } from "../../../../lib/templates/templateGridPresentation";
import { useTranslation } from "../../../contexts/MessagesContext";
import { CreateFlowHeaderLockup } from "../components/CreateFlowHeaderLockup";
import { CreateFlowStepShell } from "../components/CreateFlowStepShell";
import { buildTemplateReviewHref } from "../utils/flowSteps";

export function CreateFlowTemplatesPageClient({
  initialGridEntries,
}: {
  initialGridEntries: TemplateGridCardEntry[];
}) {
  const t = useTranslation("pages.templates");

  return (
    <CreateFlowStepShell
      contentTopBelowMd="space-1400"
      className="md:pt-[var(--space-1000)]"
    >
      <div className="flex w-full min-w-0 flex-col gap-6 pb-8">
        <CreateFlowHeaderLockup
          title={t("title")}
          description={t("subtitle")}
          justification="left"
        />
        <GovernanceTemplateGrid
          entries={initialGridEntries}
          titleAs="h2"
          hrefForTemplate={(slug) =>
            buildTemplateReviewHref(slug, { fromCreateWizard: true })
          }
        />
      </div>
    </CreateFlowStepShell>
  );
}
