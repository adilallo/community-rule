"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Rule from "../Rule";
import type { Category, RuleProps } from "../Rule";
import { getAssetPath } from "../../../../lib/assetUtils";
import type { RuleTemplateDto } from "../../../../lib/create/fetchTemplates";
import { templateReviewDataForSlug } from "../../../../lib/create/templateReviewMapping";
import {
  getGovernanceTemplateCatalogEntry,
} from "../../../../lib/templates/governanceTemplateCatalog";
import { TEMPLATE_GRID_FALLBACK_PRESENTATION } from "../../../../lib/templates/templateGridPresentation";
import { templateSummaryFromBody } from "../../../../lib/templates/templateSummary";
import { TemplateChipDetailModal } from "./TemplateChipDetailModal";

export interface TemplateReviewCardProps {
  template: RuleTemplateDto;
  /** Merged onto Rule `className`. */
  ruleCardClassName?: string;
  /** Rule size; create-flow passes `L` at/above `md`, `M` below (640px). */
  size?: RuleProps["size"];
}

/**
 * Expanded Rule for template review: surfaces + icon from Figma catalog (21764-16435);
 * tag rows from the remade catalog chips. Chip clicks open a read-only detail
 * modal per facet group (values / communication / membership / decision-making /
 * conflict management) so reviewers can see what each chip means without editing.
 */
export function TemplateReviewCard({
  template,
  ruleCardClassName = "",
  size = "L",
}: TemplateReviewCardProps) {
  const catalog = getGovernanceTemplateCatalogEntry(template.slug);
  const pres = catalog ?? TEMPLATE_GRID_FALLBACK_PRESENTATION;
  const { categories: rawCategories, chipDetailsByChipId } = useMemo(
    () => templateReviewDataForSlug(template.slug, template.body),
    [template.slug, template.body],
  );
  const summary = templateSummaryFromBody(template.description, template.body);

  const [activeChipId, setActiveChipId] = useState<string | null>(null);

  const categories = useMemo<Category[]>(
    () =>
      rawCategories.map((category) => ({
        ...category,
        chipAriaMode: "label",
        onChipClick: (_categoryName, chipId) => {
          setActiveChipId(chipId);
        },
      })),
    [rawCategories, setActiveChipId],
  );

  const activeDetail =
    activeChipId !== null ? chipDetailsByChipId[activeChipId] ?? null : null;

  return (
    <>
      <Rule
        title={template.title}
        sizeLabel={catalog?.size}
        description={summary}
        expanded
        size={size}
        categories={categories}
        backgroundColor={pres.backgroundColor}
        className={ruleCardClassName}
        hideCategoryAddButton
        icon={
          <Image
            src={getAssetPath(pres.iconPath)}
            alt={template.title}
            width={106}
            height={106}
            className="size-full"
          />
        }
      />
      <TemplateChipDetailModal
        isOpen={activeChipId !== null}
        onClose={() => setActiveChipId(null)}
        detail={activeDetail}
      />
    </>
  );
}
