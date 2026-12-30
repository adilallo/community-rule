import { stat } from "node:fs/promises";
import { communityLogoUrl } from "../create/communityLogoUrl";
import { convertLogo } from "./convertLogo";
import { prisma } from "./db";
import { ownRuleLogoPath } from "./ruleLogoPath";
import { maxBytesForPurpose } from "./uploads/uploadConstants";

/** Twice the 56 it is shown at. */
const INVITE_LOGO_PIXELS = 112;

/**
 * The community's logo for the card in an invitation. It travels inside the
 * email: the file's own address opens only for the Rule's readers, and a mail
 * app is not logged in. PNG, because Outlook shows no WebP.
 */
export async function readInviteLogo(
  stakeholderId: string,
): Promise<Buffer | null> {
  const row = await prisma.ruleStakeholder.findUnique({
    where: { id: stakeholderId },
    select: { rule: { select: { id: true, document: true } } },
  });
  const document = row?.rule.document;
  if (!document || typeof document !== "object" || Array.isArray(document)) {
    return null;
  }
  const url = communityLogoUrl(document.communityAvatarUrl);
  if (!url) return null;
  const path = await ownRuleLogoPath(row.rule.id, url);
  if (!path) return null;
  if ((await stat(path)).size > maxBytesForPurpose("communityAvatar")) {
    return null;
  }
  return convertLogo(path, (logo) =>
    logo
      .rotate()
      .resize(INVITE_LOGO_PIXELS, INVITE_LOGO_PIXELS, { fit: "cover" })
      .png()
      .toBuffer(),
  );
}
