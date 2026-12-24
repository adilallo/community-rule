"use client";

import { memo } from "react";
import Section from "../Section";
import TextBlock from "../TextBlock";
import type { CommunityRuleProps } from "./CommunityRule.types";

/**
 * Figma: **Sections** canvas, “Community Rule” frame (16489:4507). Composes
 * **`Section`** (22002:30757) + **`TextBlock`** (22001:29793); canonical code under **`type/CommunityRule`**.
 */

const SECTION_GAP = "var(--space-1800)";
const TEAL_BG = "var(--color-teal-teal50, #c9fef9)";

function CommunityRuleView({
  sections,
  className = "",
  sectionIdPrefix,
  useCardStyle = false,
  cardAccentColor,
}: CommunityRuleProps) {
  const accent = cardAccentColor ?? TEAL_BG;
  const rootClass = useCardStyle
    ? `rounded-[12px] bg-white pl-4 ${className}`
    : className;
  const rootStyle = useCardStyle
    ? {
        gap: SECTION_GAP,
        // Inset bar (not border) — Safari mishandles `border-left` + CSS variable accent colors.
        boxShadow: `inset 4px 0 0 0 ${accent}`,
      }
    : { gap: SECTION_GAP };

  return (
    <div className={`flex flex-col min-w-0 ${rootClass}`} style={rootStyle}>
      {sections.map((ruleSection, sectionIndex) => (
        <Section
          key={sectionIndex}
          id={
            sectionIdPrefix ? `${sectionIdPrefix}-${sectionIndex}` : undefined
          }
          categoryName={ruleSection.categoryName}
          showRail={!useCardStyle}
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
                  />
                </li>
              );
            })}
          </ul>
        </Section>
      ))}
    </div>
  );
}

CommunityRuleView.displayName = "CommunityRuleView";

export default memo(CommunityRuleView);
