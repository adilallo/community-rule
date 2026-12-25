type NamedValue = { label: string };

function normalizeName(name: string): string {
  return name.trim().replace(/\s+/g, " ").toLowerCase();
}

/** Values whose name holds the typed text anywhere. Empty text keeps them all. */
export function matchCoreValues<T extends NamedValue>(
  values: readonly T[],
  query: string,
): T[] {
  const text = normalizeName(query);
  return values.filter((value) => normalizeName(value.label).includes(text));
}

/**
 * The value that already has this name. When there is one, search hides
 * "Add" and Write a value opens it, so a Rule never holds one value twice.
 */
export function findCoreValueByName<T extends NamedValue>(
  values: readonly T[],
  name: string,
): T | undefined {
  const text = normalizeName(name);
  return values.find((value) => normalizeName(value.label) === text);
}
