/**
 * Localized label for a duplicated method card. Supports a "%s" placeholder or
 * a suffix appended to the base label (e.g. `" (copy)"`).
 */
export function duplicateMethodCardTitle(
  baseLabel: string,
  duplicateTitleSuffix: string,
): string {
  if (duplicateTitleSuffix.includes("%s")) {
    return duplicateTitleSuffix.replaceAll("%s", baseLabel);
  }
  return `${baseLabel}${duplicateTitleSuffix}`;
}

export function omitIdFromStringRecord<V>(
  record: Record<string, V> | undefined,
  id: string,
): Record<string, V> | undefined {
  if (!record || !(id in record)) {
    return record;
  }
  const next: Record<string, V> = { ...record };
  delete next[id];
  return Object.keys(next).length > 0 ? next : undefined;
}
