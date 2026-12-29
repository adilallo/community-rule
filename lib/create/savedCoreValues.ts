import coreValuesMessages from "../../messages/en/create/customRule/coreValues.json";

/**
 * The values people can pick and the retired ones, in the alphabetical order of
 * the values step. Read this list for a value a Rule, draft or template already
 * holds, or its name, meaning and place are lost.
 */
export const SAVED_CORE_VALUES = [
  ...coreValuesMessages.values,
  ...coreValuesMessages.retiredValues,
].sort(byLabel);

function byLabel(a: { label: string }, b: { label: string }): number {
  return a.label.localeCompare(b.label, "en", { sensitivity: "base" });
}

const SAVED_IDS = new Set(SAVED_CORE_VALUES.map(({ id }) => id));

/**
 * The order people see on the values step: what the community wrote, as it
 * stands, then the library's by name. Sort only what is shown. A stored Rule
 * in another order would no longer match its own document.
 */
export function inValuesStepOrder<T extends { id: string; label: string }>(
  values: readonly T[],
): T[] {
  return [
    ...values.filter(({ id }) => !SAVED_IDS.has(id)),
    ...values.filter(({ id }) => SAVED_IDS.has(id)).sort(byLabel),
  ];
}

const RETIRED_IDS = new Set(
  coreValuesMessages.retiredValues.map(({ id }) => id),
);

export function isRetiredCoreValue(id: string): boolean {
  return RETIRED_IDS.has(id);
}
