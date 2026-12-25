/**
 * Figma: "Content page Template" (19003:23305)
 * https://www.figma.com/design/agv0VBLiBlcnSAaiAORgPR/Community-Rule-System?node-id=19003-23305
 */
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import messages from "../../../messages/en/index";
import { legalPathForSlug } from "../../../lib/legalSyntheticPost";
import { isPageEnabled } from "../../../lib/pageSwitches";
import { routeMetadata } from "../../../lib/siteMetadata";
import LegalDocumentPage, {
  legalPageMetadata,
} from "../_components/LegalDocumentPage";

const SLUG = "privacy" as const;
const PATH = legalPathForSlug(SLUG);

export function generateMetadata(): Metadata {
  if (!isPageEnabled(SLUG)) notFound();
  return routeMetadata(
    PATH,
    legalPageMetadata(messages.metadata.privacy, messages.pages.privacy),
  );
}

export default function PrivacyPage() {
  if (!isPageEnabled(SLUG)) notFound();
  return (
    <LegalDocumentPage
      slug={SLUG}
      path={PATH}
      page={messages.pages.privacy}
    />
  );
}
