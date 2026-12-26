function rowsOf(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

/**
 * A draft keeps the added sections of values and agreements that are not in the
 * Rule, files included. In the document, everyone who can read the Rule would
 * receive them, and Rules finished earlier can still hold some.
 */
export function withoutExtraSections<T>(document: T): T {
  if (
    !document ||
    typeof document !== "object" ||
    !("customMethodCardFieldBlocksById" in document)
  ) {
    return document;
  }
  const { customMethodCardFieldBlocksById, ...rest } = document as Record<
    string,
    unknown
  >;
  const inRule = new Set<unknown>([
    ...rowsOf(rest.coreValues).map(
      (row) => (row as { chipId?: unknown } | null)?.chipId,
    ),
    ...Object.values(rest.methodSelections ?? {})
      .flatMap(rowsOf)
      .map((row) => (row as { id?: unknown } | null)?.id),
  ]);
  const kept = Object.entries(customMethodCardFieldBlocksById ?? {}).filter(
    ([id]) => inRule.has(id),
  );
  return {
    ...rest,
    ...(kept.length > 0
      ? { customMethodCardFieldBlocksById: Object.fromEntries(kept) }
      : {}),
  } as T;
}
