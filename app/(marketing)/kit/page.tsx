/**
 * Figma: "C8 Kit page / 1440+" (25218:120616) on "Content page Template" (19003:23305)
 * https://www.figma.com/design/agv0VBLiBlcnSAaiAORgPR/Community-Rule-System?node-id=25218-120616
 */
import type { Metadata } from "next";
import messages from "../../../messages/en/index";
import { legalPathForSlug } from "../../../lib/legalSyntheticPost";
import { routeMetadata } from "../../../lib/siteMetadata";
import LegalDocumentPage, {
  legalPageMetadata,
} from "../_components/LegalDocumentPage";

const SLUG = "kit" as const;
const PATH = legalPathForSlug(SLUG);

export function generateMetadata(): Metadata {
  return routeMetadata(
    PATH,
    legalPageMetadata(messages.metadata.kit, messages.pages.kit),
  );
}

export default function KitPage() {
  return (
    <LegalDocumentPage slug={SLUG} path={PATH} page={messages.pages.kit} />
  );
}
