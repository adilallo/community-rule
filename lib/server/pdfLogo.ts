import { PDF_LOGO_PIXELS } from "../create/ruleExport";
import { convertLogo } from "./convertLogo";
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

/** The Rule's logo as a square JPEG: a PDF takes no WebP or GIF. */
export async function readPdfLogo(
  ruleId: string,
  url: string,
): Promise<Uint8Array | null> {
  const path = await ownRuleLogoPath(ruleId, url);
  if (!path) return null;
  return convertLogo(path, (logo) =>
    logo
      .rotate()
      .resize(PDF_LOGO_PIXELS, PDF_LOGO_PIXELS, { fit: "cover" })
      .flatten({ background: "#fff" })
      .jpeg({ quality: 92 })
      .toBuffer(),
  );
}
