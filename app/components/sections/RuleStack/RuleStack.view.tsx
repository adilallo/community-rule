"use client";

import SectionHeader from "../../type/SectionHeader";
import Button from "../../buttons/Button";
import { GovernanceTemplateGrid } from "../GovernanceTemplateGrid";
import { GovernanceTemplateGridSkeleton } from "../GovernanceTemplateGrid/GovernanceTemplateGridSkeleton";
import type { RuleStackViewProps } from "./RuleStack.types";

export function RuleStackView({
  className,
  onTemplateClick,
  hrefForTemplate,
  gridEntries,
  sectionTitle,
  sectionSubtitle,
  seeAllTemplatesLabel,
}: RuleStackViewProps) {
  return (
    <section
      data-figma-node="17435:19767"
      className={`page-container section-space heading-gap flex flex-col ${className}`.trim()}
    >
      <SectionHeader
        title={sectionTitle}
        subtitle={sectionSubtitle}
        hasSmallPhoneText
      />

      {gridEntries === null ? (
        <GovernanceTemplateGridSkeleton count={4} hasSize={false} />
      ) : (
        <GovernanceTemplateGrid
          entries={gridEntries}
          hrefForTemplate={hrefForTemplate}
          onTemplateClick={onTemplateClick}
          hasSize={false}
        />
      )}

      <div className="flex w-full justify-center">
        <Button
          buttonType="outline"
          palette="default"
          size="large"
          href="/templates"
        >
          {seeAllTemplatesLabel}
        </Button>
      </div>
    </section>
  );
}
