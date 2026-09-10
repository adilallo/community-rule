"use client";

import SectionHeader from "../../type/SectionHeader";
import Button from "../../buttons/Button";
import { GovernanceTemplateGrid } from "../GovernanceTemplateGrid";
import { GovernanceTemplateGridSkeleton } from "../GovernanceTemplateGrid/GovernanceTemplateGridSkeleton";
import type { RuleStackViewProps } from "./RuleStack.types";

/** Figma **Section / RuleStack** [22085:860413](https://www.figma.com/design/agv0VBLiBlcnSAaiAORgPR/Community-Rule-System?node-id=22085-860413&m=dev). */
export function RuleStackView({
  className,
  onTemplateClick,
  hrefForTemplate,
  gridEntries,
  sectionTitle,
  sectionSubtitle,
  seeAllTemplatesLabel,
  twoColumnsFromMd = false,
}: RuleStackViewProps) {
  return (
    <section
      data-figma-node="22085-860413"
      className={`
        w-full bg-transparent flex flex-col
        px-[20px] py-[32px]
        min-[640px]:px-[32px] min-[640px]:py-[48px]
        min-[1024px]:px-[64px] min-[1024px]:py-[64px]
        min-[1440px]:px-[96px]
        gap-[24px]
        min-[1024px]:gap-[40px]
        ${className}
      `}
    >
      <SectionHeader
        title={sectionTitle}
        subtitle={sectionSubtitle}
        variant="multi-line"
        ruleStackDesktopTypeScale
        twoColumnsFromMd={twoColumnsFromMd}
      />

      {gridEntries === null ? (
        <GovernanceTemplateGridSkeleton
          count={4}
          twoColumnsFromMd={twoColumnsFromMd}
        />
      ) : (
        <GovernanceTemplateGrid
          entries={gridEntries}
          hrefForTemplate={hrefForTemplate}
          onTemplateClick={onTemplateClick}
          twoColumnsFromMd={twoColumnsFromMd}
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
