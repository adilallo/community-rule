import Button from "../../../../components/buttons/Button";
import CreateRuleButton from "../../../../components/buttons/CreateRuleButton";

/** Figma: "Story actions" (26635:298014) */
export default function StoryActions({
  ruleHref,
  readRule,
  createRule,
  filledButtonClass,
}: {
  ruleHref: string;
  readRule: string;
  createRule: string;
  filledButtonClass?: string;
}) {
  return (
    <div
      data-figma-node="26635:298014"
      className="page-container pb-[var(--space-800)]"
    >
      <div className="page-measure flex flex-wrap gap-[var(--space-300)] md:max-lg:justify-center">
        <Button
          href={ruleHref}
          size="large"
          palette="inverse"
          className={filledButtonClass}
        >
          {readRule}
        </Button>
        <CreateRuleButton size="large" buttonType="outline" palette="inverse">
          {createRule}
        </CreateRuleButton>
      </div>
    </div>
  );
}
