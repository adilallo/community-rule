import Alert from "../../components/modals/Alert";
import { createCompletedPath } from "../../(app)/create/utils/createFlowPaths";

interface RuleInThisBrowserProps {
  rule: { id: string; title: string };
  description: string;
  openLabel: string;
}

/** Home's way back to a Rule finished without logging in. */
export function RuleInThisBrowser({
  rule,
  description,
  openLabel,
}: RuleInThisBrowserProps) {
  return (
    <Alert
      status="neutral"
      quiet
      hasLeadingIcon={false}
      title={rule.title}
      description={
        <span className="block pt-[var(--space-100)] md:pt-0">
          {description}
        </span>
      }
      actionLabel={openLabel}
      actionHref={createCompletedPath({ ruleId: rule.id })}
      className="pr-[var(--space-200)] [overflow-wrap:anywhere]"
    />
  );
}
