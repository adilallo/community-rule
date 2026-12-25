"use client";

import Button from "../../../../components/buttons/Button";
import { useCreateRuleLink } from "../../../../hooks";

/** Figma: "Story actions" (26635:298014) */
export default function StoryActions({
  ruleHref,
  readRule,
  createRule,
}: {
  ruleHref: string;
  readRule: string;
  createRule: string;
}) {
  const createRuleLink = useCreateRuleLink();
  return (
    <div
      data-figma-node="26635:298014"
      className="page-container pb-[var(--space-800)]"
    >
      <div className="page-measure flex flex-wrap gap-[var(--space-300)]">
        <Button href={ruleHref} size="large" palette="inverse">
          {readRule}
        </Button>
        <Button
          {...createRuleLink}
          size="large"
          buttonType="outline"
          palette="inverse"
        >
          {createRule}
        </Button>
      </div>
    </div>
  );
}
