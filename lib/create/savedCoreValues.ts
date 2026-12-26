import coreValuesMessages from "../../messages/en/create/customRule/coreValues.json";

/**
 * The values people can pick, and the retired ones after them. Read this list
 * for a value a Rule or draft already holds, or its name and meaning are lost.
 */
export const SAVED_CORE_VALUES = [
  ...coreValuesMessages.values,
  ...coreValuesMessages.retiredValues,
];

const RETIRED_IDS = new Set(
  coreValuesMessages.retiredValues.map(({ id }) => id),
);

export function isRetiredCoreValue(id: string): boolean {
  return RETIRED_IDS.has(id);
}
