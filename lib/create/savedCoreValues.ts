import coreValuesMessages from "../../messages/en/create/customRule/coreValues.json";

/**
 * The values people can pick and the retired ones, in the alphabetical order of
 * the values step. Read this list for a value a Rule, draft or template already
 * holds, or its name, meaning and place are lost.
 */
export const SAVED_CORE_VALUES = [
  ...coreValuesMessages.values,
  ...coreValuesMessages.retiredValues,
].sort((a, b) => a.label.localeCompare(b.label, "en", { sensitivity: "base" }));

const RETIRED_IDS = new Set(
  coreValuesMessages.retiredValues.map(({ id }) => id),
);

export function isRetiredCoreValue(id: string): boolean {
  return RETIRED_IDS.has(id);
}
