import { defaultScopeChips } from "../../messages/en/create/customRule/decisionApproaches.json";

export const CHANGING_THIS_RULE_SCOPE = "Changing this Rule";
export const SPENDING_OVER_500_SCOPE = "Spending over $500";

/**
 * The names a checklist beside the deck once ticked on a card. Saved Rules hold
 * them in these words, and a card can have them ticked and none of its own.
 */
const CHECKLIST_SCOPES: ReadonlySet<string> = new Set([
  "Everyday decisions",
  "Big decisions",
  CHANGING_THIS_RULE_SCOPE,
  "Emergencies",
  "Shared money",
  "Spending",
  "Roles and working groups",
]);

/** The scopes every decision card offers, then the ones this card adds. */
export function withDecisionApproachKeyResourceScopes(
  scopes: readonly string[],
): string[] {
  return [...new Set([...defaultScopeChips, ...scopes])];
}

export function withoutDecisionApproachKeyResourceLabels(
  scopes: readonly string[],
): string[] {
  return scopes.filter((scope) => !CHECKLIST_SCOPES.has(scope));
}

/**
 * Publish selected original scopes (or all originals when none are picked)
 * plus any checked key-resource labels. Checking a key resource must not drop
 * unselected default scopes.
 */
export function decisionApproachScopeForPublish(
  applicableScope: readonly unknown[],
  selectedApplicableScope: readonly unknown[],
): string[] {
  const asStrings = (values: readonly unknown[]): string[] =>
    values.filter((value): value is string => typeof value === "string");
  const original = withoutDecisionApproachKeyResourceLabels(
    asStrings(applicableScope),
  );
  const selected = asStrings(selectedApplicableScope);
  const hasSelectedOther =
    withoutDecisionApproachKeyResourceLabels(selected).length > 0;
  return [...new Set(hasSelectedOther ? selected : [...original, ...selected])];
}
