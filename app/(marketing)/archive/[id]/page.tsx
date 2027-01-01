import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache, type CSSProperties } from "react";
import messages from "../../../../messages/en/index";
import { archivedRuleSections } from "../../../../lib/archivedRule";
import { ruleSurfaceColor } from "../../../../lib/create/previewSurfaceColor";
import { getArchivedRule } from "../../../../lib/server/archivedRules";
import {
  NO_INDEX_ROBOTS,
  NOT_FOUND_METADATA,
  routeMetadata,
} from "../../../../lib/siteMetadata";
import CommunityLogo from "../../../components/asset/CommunityLogo";
import { RuleColumns } from "../../../components/type/CommunityRule/RuleColumns";

interface PageProps {
  params: Promise<{ id: string }>;
}

const loadRule = cache(getArchivedRule);

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const rule = await loadRule((await params).id);
  if (!rule) return NOT_FOUND_METADATA;
  const path = `/archive/${rule.id}`;
  const title = rule.title || messages.pages.archivedRule.untitled;
  const description = rule.summary || undefined;
  return routeMetadata(path, {
    title,
    description,
    robots: NO_INDEX_ROBOTS,
    openGraph: {
      title,
      description,
      type: "article",
      url: path,
      siteName: messages.metadata.siteName,
    },
    twitter: { card: "summary_large_image", title, description },
  });
}

/** A Rule from the earlier site, to read only. Figma has no frame for it. */
export default async function ArchivedRulePage({ params }: PageProps) {
  const rule = await loadRule((await params).id);
  if (!rule) notFound();

  const words = messages.pages.archivedRule;
  const title = rule.title || words.untitled;
  return (
    <article
      className="section-tint min-h-screen"
      style={{ "--section-surface": ruleSurfaceColor(null) } as CSSProperties}
    >
      <RuleColumns
        title={title}
        description={rule.summary || undefined}
        logo={<CommunityLogo src={null} name={title} />}
        agreement={
          <div className="rounded-[var(--radius-200)] border border-[var(--color-content-invert-primary)] p-[var(--space-500)]">
            <p className="measure-medium text-small-paragraph text-[var(--color-content-invert-primary)]">
              {words.notice}
            </p>
          </div>
        }
        sections={archivedRuleSections(rule.modules, words)}
        hasPageScroll
      />
    </article>
  );
}
