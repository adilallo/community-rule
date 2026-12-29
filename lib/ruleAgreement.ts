export type RuleAgreement = {
  recorded: boolean;
  date: string | null;
  how: string | null;
  /** The Rule changed after this agreement was recorded. */
  changed: boolean;
};

export function emptyRuleAgreement(): RuleAgreement {
  return { recorded: false, date: null, how: null, changed: false };
}

export function parseRuleAgreement(value: unknown): RuleAgreement | null {
  if (!value || typeof value !== "object") return null;
  const o = value as Record<string, unknown>;
  if (typeof o.recorded !== "boolean") return null;
  return {
    recorded: o.recorded,
    date: typeof o.date === "string" && o.date.trim().length > 0 ? o.date : null,
    how: typeof o.how === "string" && o.how.trim().length > 0 ? o.how : null,
    changed: o.changed === true,
  };
}
