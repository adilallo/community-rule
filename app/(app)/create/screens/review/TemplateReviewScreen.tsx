"use client";

import { useEffect } from "react";
import { TemplateReviewCard } from "../../../../components/cards/TemplateReviewCard";
import { useTranslation } from "../../../../contexts/MessagesContext";
import type { RuleTemplateDto } from "../../../../../lib/create/fetchTemplates";
import { getGovernanceTemplateCatalogEntry } from "../../../../../lib/templates/governanceTemplateCatalog";
import {
  CREATE_FLOW_REVIEW_RULE_LAYOUT_CLASS,
  CreateFlowLockupCardStepShell,
} from "../../components/CreateFlowLockupCardStepShell";
import { useTemplateShown } from "../../context/TemplateShownContext";
import { useCreateFlowMdUp } from "../../hooks/useCreateFlowMdUp";

/** Template page: name and words beside its card (Figma `22142-898702`, phone `24991-41568`). */
export function TemplateReviewScreen({
  template,
}: {
  template: RuleTemplateDto;
}) {
  const mdUp = useCreateFlowMdUp();
  const t = useTranslation("create.templateReview");
  const { setShown } = useTemplateShown();
  const catalog = getGovernanceTemplateCatalogEntry(template.slug);

  useEffect(() => {
    setShown(true);
    return () => setShown(false);
  }, [setShown]);

  return (
    <CreateFlowLockupCardStepShell
      fadeIn
      lockupTitle={template.title}
      lockupDescription={
        catalog
          ? `${catalog.about}\n\n${catalog.goodFor}`
          : t("intro.description")
      }
    >
      <TemplateReviewCard
        template={template}
        ruleCardClassName={CREATE_FLOW_REVIEW_RULE_LAYOUT_CLASS}
        size={mdUp ? "L" : "M"}
      />
    </CreateFlowLockupCardStepShell>
  );
}
