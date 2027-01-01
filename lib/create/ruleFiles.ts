type RuleFile = {
  address: string;
  /** The value or agreement it is in. */
  cardTitle?: string;
};

type Json = Record<string, unknown>;

const rowsOf = (value: unknown): Json[] =>
  Array.isArray(value)
    ? value.filter((row): row is Json => !!row && typeof row === "object")
    : [];

/**
 * Every file a value or an agreement in a Rule names. An address somebody
 * typed into a text is not one, and the logo is left out.
 */
export function ruleFiles(document: unknown): RuleFile[] {
  if (!document || typeof document !== "object") return [];
  const {
    sections,
    coreValues,
    methodSelections,
    customMethodCardFieldBlocksById,
  } = document as Json;
  const files: RuleFile[] = [];
  const add = (address: unknown, cardTitle?: unknown) => {
    if (typeof address !== "string" || !address.trim()) return;
    files.push({
      address: address.trim(),
      ...(typeof cardTitle === "string" && cardTitle.trim()
        ? { cardTitle: cardTitle.trim() }
        : {}),
    });
  };
  for (const entry of rowsOf(sections).flatMap(({ entries }) =>
    rowsOf(entries),
  )) {
    for (const { imageUrl, fileUrl } of rowsOf(entry.blocks)) {
      add(imageUrl, entry.title);
      add(fileUrl, entry.title);
    }
  }
  const titles = new Map<unknown, unknown>([
    ...rowsOf(coreValues).map(({ chipId, label }) => [chipId, label] as const),
    ...Object.values(methodSelections ?? {})
      .flatMap(rowsOf)
      .map(({ id, label }) => [id, label] as const),
  ]);
  for (const [id, blocks] of Object.entries(
    customMethodCardFieldBlocksById ?? {},
  )) {
    for (const { assetUrl } of rowsOf(blocks)) add(assetUrl, titles.get(id));
  }
  return files;
}
