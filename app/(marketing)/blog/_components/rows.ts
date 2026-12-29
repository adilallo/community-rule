import type { Words } from "../../../../lib/keptPart";

/** How many rows it takes to show every word written in `<name>-<row>-<column>`. */
export function writtenRows(words: Words, name: string): number {
  return Math.max(
    0,
    ...Object.keys(words).map((key) => {
      const [, table, row] = /^(.+)-(\d+)-\d+$/.exec(key) ?? [];
      return table === name ? Number(row) + 1 : 0;
    }),
  );
}
