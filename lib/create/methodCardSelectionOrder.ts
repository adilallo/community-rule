/**
 * Saves a newly added card first. This is the order picks were made in, not the
 * order cards are listed in, which is {@link pickedCardIdsInDeckOrder}.
 */
export function moveFacetSelectionIdToFront(
  prev: readonly string[],
  id: string,
): string[] {
  const without = prev.filter((x) => x !== id);
  return [id, ...without];
}
