/**
 * Figma: "Content page Template" (19003:23305)
 * https://www.figma.com/design/agv0VBLiBlcnSAaiAORgPR/Community-Rule-System?node-id=19003-23305
 */
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import messages from "../../../messages/en/index";
import { legalPathForSlug } from "../../../lib/legalSyntheticPost";
import { isPrivacyPolicyEnabled } from "../../../lib/privacyPolicyEnabled";
import { routeMetadata } from "../../../lib/siteMetadata";
import LegalDocumentPage, {
  legalPageMetadata,
} from "../_components/LegalDocumentPage";

const SLUG = "privacy" as const;
const PATH = legalPathForSlug(SLUG);

export function generateMetadata(): Metadata {
  if (!isPrivacyPolicyEnabled()) notFound();
  return routeMetadata(
    PATH,
    legalPageMetadata(messages.metadata.privacy, messages.pages.privacy),
  );
}

export default function PrivacyPage() {
  if (!isPrivacyPolicyEnabled()) notFound();
  return (
    <LegalDocumentPage
      slug={SLUG}
      path={PATH}
      page={messages.pages.privacy}
    />
  );
}
