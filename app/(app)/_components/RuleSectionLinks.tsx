"use client";

import { useTranslation } from "../../contexts/MessagesContext";
import type { CommunityRuleSection } from "../../components/type/CommunityRule/CommunityRule.types";

/** Pass to `CommunityRule` on the same page, or the links go nowhere. */
export const RULE_SECTION_ID_PREFIX = "rule-section";

export function RuleSectionLinks({
  sections,
}: {
  sections: readonly CommunityRuleSection[];
}) {
  const t = useTranslation("pages.invite");
  if (sections.length === 0) return null;

  return (
    <nav aria-label={t("sectionsAria")} className="print:hidden">
      <ul className="flex flex-wrap gap-x-[var(--space-400)]">
        {sections.map((section, index) => (
          <li key={section.categoryName}>
            <a
              href={`#${RULE_SECTION_ID_PREFIX}-${index}`}
              className="flex h-[44px] items-center text-small-paragraph text-[var(--color-content-invert-primary)] underline lg:h-[32px]"
            >
              {section.categoryName}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
