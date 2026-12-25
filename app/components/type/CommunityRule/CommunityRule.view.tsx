"use client";

import { memo, useMemo } from "react";
import SectionBar from "../../navigation/SectionBar";
import Section from "../Section";
import TextBlock from "../TextBlock";
import type { CommunityRuleProps } from "./CommunityRule.types";

/**
 * Figma: **Sections** canvas, “Community Rule” frame (16489:4507). Composes
 * **`Section`** (22002:30757) + **`TextBlock`** (22001:29793); canonical code under **`type/CommunityRule`**.
 */

const SECTION_GAP = "var(--space-1800)";

function CommunityRuleView({
  sections,
  className = "",
  hasSectionMenu = false,
}: CommunityRuleProps) {
  const menuSections = useMemo(
    () =>
      hasSectionMenu
        ? sections.map(({ categoryName }, index) => ({
            id: `rule-section-${index}`,
            label: categoryName,
          }))
        : undefined,
    [hasSectionMenu, sections],
  );

  const list = (
    <div
      className={`flex flex-col min-w-0 ${className}`}
      style={{ gap: SECTION_GAP }}
    >
      {sections.map((ruleSection, sectionIndex) => (
        <Section
          key={sectionIndex}
          id={menuSections?.[sectionIndex].id}
          menuSections={menuSections}
          categoryName={ruleSection.categoryName}
        >
          <ul className="m-0 flex min-w-0 list-none flex-col gap-6 p-0">
            {ruleSection.entries.map((entry, entryIndex) => {
              const hasBlocks = Boolean(entry.blocks?.length);
              return (
                <li key={entryIndex} className="min-w-0">
                  <TextBlock
                    title={entry.title}
                    body={entry.body}
                    rows={hasBlocks ? entry.blocks : undefined}
                    hasLabelTitle={hasSectionMenu}
                  />
                </li>
              );
            })}
          </ul>
        </Section>
      ))}
    </div>
  );

  if (!menuSections) return list;
  return (
    <div className="min-w-0">
      <SectionBar sections={menuSections} align="rule" palette="inverse" />
      {list}
    </div>
  );
}

CommunityRuleView.displayName = "CommunityRuleView";

export default memo(CommunityRuleView);
