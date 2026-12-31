import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import messages from "../../../../messages/en/index";
import { isShareSlug } from "../../../../lib/sharePaths";
import {
  SHARE_LOOKUP_MISS_INTERVAL_MS,
  getReadablePublishedRule,
} from "../../../../lib/server/publishedRules";
import { rateLimitKey } from "../../../../lib/server/rateLimit";
import { getSessionUser } from "../../../../lib/server/session";
import { communityLogoUrl } from "../../../../lib/create/communityLogoUrl";
import { ruleSurfaceColor } from "../../../../lib/create/previewSurfaceColor";
import { parsePublishedDocumentForCommunityRuleDisplay } from "../../../../lib/create/publishedDocumentToDisplaySections";
import { communityPossessive } from "../../../../lib/create/ruleInviteCardMeta";
import { NO_INDEX_ROBOTS, routeMetadata } from "../../../../lib/siteMetadata";
import { RuleReaderAgreement } from "../../../(app)/_components/RuleReaderAgreement";
import CommunityLogo from "../../../components/asset/CommunityLogo";
import { RuleColumns } from "../../../components/type/CommunityRule/RuleColumns";

interface PageProps {
  params: Promise<{ shareSlug: string }>;
}

async function clientIp(): Promise<string> {
  const headerStore = await headers();
  return (
    headerStore.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    headerStore.get("x-real-ip") ||
    "unknown"
  );
}

/** Slugs are stored in lower case, but people retype links in any case. */
async function readShareSlug(params: PageProps["params"]): Promise<string> {
  return (await params).shareSlug.toLowerCase();
}

async function loadSharedRule(shareSlug: string) {
  const ip = await clientIp();
  if (!isShareSlug(shareSlug)) {
    const limited = rateLimitKey(
      `share-lookup-miss:${ip}`,
      SHARE_LOOKUP_MISS_INTERVAL_MS,
    );
    if (!limited.ok) return null;
    return null;
  }
  const user = await getSessionUser();
  return getReadablePublishedRule({
    idOrSlug: shareSlug,
    user,
    viaShareSlug: true,
    requestPath: `/r/${shareSlug}`,
    throwOnFailedLookup: true,
    failedLookupKey: ip,
  });
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const shareSlug = await readShareSlug(params);
  const resolved = await loadSharedRule(shareSlug);
  if (!resolved) {
    notFound();
  }
  const { rule } = resolved;
  const description =
    typeof rule.summary === "string" && rule.summary.trim().length > 0
      ? rule.summary
      : undefined;
  const title = `${communityPossessive(rule.title)} Rule`;
  return routeMetadata(`/r/${shareSlug}`, {
    title,
    description,
    robots: NO_INDEX_ROBOTS,
    openGraph: {
      title,
      description,
      type: "article",
      url: `/r/${shareSlug}`,
      siteName: messages.metadata.siteName,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  });
}

export default async function SharedRuleDetailPage({ params }: PageProps) {
  const shareSlug = await readShareSlug(params);
  const resolved = await loadSharedRule(shareSlug);
  if (!resolved) {
    notFound();
  }
  const { rule, hasMaker, agreement } = resolved;

  const document = rule.document as Record<string, unknown> | null;
  const sections = parsePublishedDocumentForCommunityRuleDisplay(rule.document);
  const description =
    typeof rule.summary === "string" && rule.summary.trim().length > 0
      ? rule.summary
      : undefined;

  return (
    <article
      className="section-tint min-h-screen"
      style={
        {
          "--section-surface": ruleSurfaceColor(rule.document),
        } as CSSProperties
      }
    >
      <RuleColumns
        title={rule.title}
        description={description}
        logo={
          <CommunityLogo
            src={communityLogoUrl(document?.communityAvatarUrl)}
            name={rule.title}
          />
        }
        agreement={
          hasMaker || agreement.recorded ? (
            <RuleReaderAgreement title={rule.title} agreement={agreement} />
          ) : undefined
        }
        sections={sections}
        hasPageScroll
      />
    </article>
  );
}
