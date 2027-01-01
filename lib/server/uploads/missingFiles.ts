import type { Prisma } from "@prisma/client";
import { ruleFiles } from "../../create/ruleFiles";
import { extractUploadIdsFromUnknown } from "./extractUploadIds";

/**
 * The files in a Rule's values and agreements that have been deleted. A Rule
 * may not be saved with one. The logo has `withoutMissingLogo`.
 *
 * Without `holdUploads` in the same transaction, only a file named here is
 * final. Another one can still be deleted before the save.
 *
 * @returns their addresses, as the document has them.
 */
export async function missingFiles(
  db: Prisma.TransactionClient,
  document: unknown,
): Promise<string[]> {
  const idByAddress = new Map<string, string>();
  for (const { address } of ruleFiles(document)) {
    if (!address.startsWith("/api/uploads/")) continue;
    const [id] = extractUploadIdsFromUnknown(address);
    if (id) idByAddress.set(address, id);
  }
  if (idByAddress.size === 0) return [];
  const rows = await db.upload.findMany({
    where: { id: { in: [...new Set(idByAddress.values())] } },
    select: { id: true },
  });
  const there = new Set(rows.map((row) => row.id));
  return [...idByAddress]
    .filter(([, id]) => !there.has(id))
    .map(([address]) => address);
}
