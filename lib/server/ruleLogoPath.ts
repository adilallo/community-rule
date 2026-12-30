import { communityLogoUrl } from "../create/communityLogoUrl";
import type { RuleExportSource } from "../create/ruleExportModel";
import { prisma } from "./db";
import { extractUploadIdsFromUnknown } from "./uploads/extractUploadIds";
import { resolveUploadedFileById } from "./uploads/resolveUploadedFile";

/**
 * A saved Rule can name any upload, so only a file that belongs to this Rule
 * is found.
 */
export async function ownRuleLogoPath(
  ruleId: string,
  url: string,
): Promise<string | null> {
  const [id] = extractUploadIdsFromUnknown(url);
  if (!id) return null;
  const upload = await prisma.upload.findFirst({
    where: { id, ruleId },
    select: { id: true },
  });
  if (!upload) return null;
  const file = await resolveUploadedFileById(upload.id);
  return file?.absolutePath ?? null;
}

/** For the PDF, which has the drawn mark when no logo is found. */
export async function pdfLogoPath({
  id,
  document,
}: RuleExportSource): Promise<string | null> {
  const url = communityLogoUrl(document.communityAvatarUrl);
  return url ? ownRuleLogoPath(id, url).catch(() => null) : null;
}
