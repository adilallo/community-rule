/**
 * Figma: "Press / Breakpoint=1024+, State=Embargoed" (24810:39764)
 * https://www.figma.com/design/agv0VBLiBlcnSAaiAORgPR/Community-Rule-System?node-id=24810-39764
 *
 * Holds the press kit on the Content page Template until the embargo lifts.
 * Live Figma (24810:39765) adds the release, screenshots and Boulder count.
 * Out of search, and out of `lib/publicSitemap.ts`, until its words are approved.
 */
import type { Metadata } from "next";
import messages from "../../../messages/en/index";
import { legalPathForSlug } from "../../../lib/legalSyntheticPost";
import { NO_INDEX_ROBOTS, routeMetadata } from "../../../lib/siteMetadata";
import LegalDocumentPage, {
  legalPageMetadata,
} from "../_components/LegalDocumentPage";

const SLUG = "press" as const;
const PATH = legalPathForSlug(SLUG);

export function generateMetadata(): Metadata {
  return routeMetadata(PATH, {
    ...legalPageMetadata(messages.metadata.press, messages.pages.press),
    robots: NO_INDEX_ROBOTS,
  });
}

export default function PressPage() {
  return (
    <LegalDocumentPage slug={SLUG} path={PATH} page={messages.pages.press} />
  );
}
