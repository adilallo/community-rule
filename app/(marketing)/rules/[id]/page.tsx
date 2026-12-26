import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { cache, type CSSProperties } from "react";
import messages from "../../../../messages/en/index";
import { invitedRulePath } from "../../../../lib/create/invitePaths";
import { getReadablePublishedRule } from "../../../../lib/server/publishedRules";
import { getRuleReader } from "../../../../lib/server/session";
import { communityLogoUrl } from "../../../../lib/create/communityLogoUrl";
import { ruleSurfaceColor } from "../../../../lib/create/previewSurfaceColor";
import { parsePublishedDocumentForCommunityRuleDisplay } from "../../../../lib/create/publishedDocumentToDisplaySections";
import { createCompletedPath } from "../../../(app)/create/utils/createFlowPaths";
import {
  robotsForPublishedRule,
  routeMetadata,
} from "../../../../lib/siteMetadata";
import CommunityLogo from "../../../components/asset/CommunityLogo";
import CommunityRule from "../../../components/type/CommunityRule";
import HeaderLockup from "../../../components/type/HeaderLockup";

interface PageProps {
  params: Promise<{ id: string }>;
}

/** The metadata and the page both load the Rule. Without `cache`, one admin visit is logged twice. */
const loadReadableRule = cache(async (id: string) => {
  const { user, isInviteSession } = await getRuleReader(id);
  const resolved = await getReadablePublishedRule({
    idOrSlug: id,
    user,
    viaShareSlug: false,
    requestPath: `/rules/${id}`,
  });
  return { resolved, isInviteSession };
});

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { id } = await params;
  const { resolved } = await loadReadableRule(id);
  if (!resolved) {
    return {
      title: messages.pages.ruleDetail.notFoundTitle,
      description: "The requested CommunityRule could not be found.",
    };
  }
  const { rule } = resolved;
  const description =
    typeof rule.summary === "string" && rule.summary.trim().length > 0
      ? rule.summary
      : undefined;
  const robots = robotsForPublishedRule(rule.isListed);
  return routeMetadata(`/rules/${rule.id}`, {
    title: rule.title,
    description,
    ...(robots ? { robots } : {}),
    openGraph: {
      title: rule.title,
      description,
      type: "article",
      url: `/rules/${rule.id}`,
      siteName: messages.metadata.siteName,
    },
    twitter: {
      card: "summary_large_image",
      title: rule.title,
      description,
    },
  });
}

export default async function PublicRuleDetailPage({ params }: PageProps) {
  const { id } = await params;
  const { resolved, isInviteSession } = await loadReadableRule(id);
  if (!resolved) {
    if (isInviteSession) {
      redirect(`/login?next=${encodeURIComponent(`/rules/${id}`)}`);
    }
    notFound();
  }
  const { rule, viewerIsOwner, viewerIsInvited } = resolved;

  if (viewerIsOwner) {
    redirect(createCompletedPath({ ruleId: rule.id }));
  }
  if (viewerIsInvited) {
    redirect(invitedRulePath(rule.id));
  }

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
      <div className="page-container flex flex-col gap-[var(--space-800)] md:gap-[var(--space-1200)] py-[var(--space-1200)] md:py-[var(--space-1800)]">
        <div className="flex flex-col gap-[var(--space-600)]">
          <CommunityLogo
            src={communityLogoUrl(document?.communityAvatarUrl)}
            name={rule.title}
          />
          <HeaderLockup
            title={rule.title}
            description={description}
            justification="left"
            size="L"
            palette="inverse"
            className="[&>h1]:text-balance"
          />
        </div>
        <CommunityRule sections={sections} />
      </div>
    </article>
  );
}
