/**
 * Figma: use case detail (22015:42619)
 * https://www.figma.com/design/agv0VBLiBlcnSAaiAORgPR/Community-Rule-System?node-id=22015-42619
 */
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import messages from "../../../../messages/en/index";
import {
  buildUseCaseSyntheticPost,
  getUseCaseDetailEntry,
  isUseCaseDetailSlug,
  USE_CASE_DETAIL_SLUGS,
  useCaseContentKeyForSlug,
  type UseCaseDetailSlug,
} from "../../../../lib/useCaseSyntheticPost";
import { getRequestSiteOrigin } from "../../../../lib/requestSiteOrigin";
import {
  absoluteSiteUrl,
  NOT_FOUND_METADATA,
  routeMetadata,
} from "../../../../lib/siteMetadata";
import ContentBanner from "../../../components/sections/ContentBanner";
import AskOrganizer from "../../../components/sections/AskOrganizer";
import StoryActions from "./_components/StoryActions";
import "../use-cases.css";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return USE_CASE_DETAIL_SLUGS.map((slug) => ({ slug }));
}

/** Search and link previews. A banner line that misleads on its own has another here. */
function previewWords(slug: UseCaseDetailSlug) {
  const contentKey = useCaseContentKeyForSlug(slug);
  const meta = messages.metadata.useCasesDetail[contentKey];
  const { description } = messages.pages.useCasesDetail[contentKey].banner;
  return { description, ...meta };
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  if (!isUseCaseDetailSlug(slug)) {
    return NOT_FOUND_METADATA;
  }

  const { title, description, keywords } = previewWords(slug);

  return routeMetadata(`/use-cases/${slug}`, {
    title,
    description,
    keywords,
    openGraph: {
      title,
      description,
      type: "website",
      siteName: messages.metadata.siteName,
    },
  });
}

export default async function UseCaseDetailPage({ params }: PageProps) {
  const { slug } = await params;
  if (!isUseCaseDetailSlug(slug)) {
    notFound();
  }

  const origin = await getRequestSiteOrigin();
  const detail = messages.pages.useCasesDetail;
  const entry = getUseCaseDetailEntry(slug, detail);
  const syntheticPost = buildUseCaseSyntheticPost(slug, detail);
  const { ruleCard, askOrganizer, hasWhiteText } = entry;
  const filledButtonClass = hasWhiteText ? "button-white" : "";
  const { storyActions } = messages.pages.useCases;

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: entry.banner.title,
    description: previewWords(slug).description,
    url: absoluteSiteUrl(`/use-cases/${slug}`, origin),
    publisher: {
      "@type": "Organization",
      name: "CommunityRule",
      url: absoluteSiteUrl("/", origin),
    },
  };

  const breadcrumbData = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: absoluteSiteUrl("/", origin),
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Learn",
        item: absoluteSiteUrl("/learn", origin),
      },
      {
        "@type": "ListItem",
        position: 3,
        name: entry.banner.title,
        item: absoluteSiteUrl(`/use-cases/${slug}`, origin),
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbData),
        }}
      />

      <div
        className={`section-tint min-h-screen ${hasWhiteText ? "section-white-text" : ""}`.trimEnd()}
        style={{ "--section-surface": entry.pageBackground } as CSSProperties}
      >
        <ContentBanner
          post={syntheticPost}
          variant="useCase"
          rulePreview={{
            title: ruleCard.title,
            description: ruleCard.description,
            backgroundColor: ruleCard.backgroundColor,
            iconPath: ruleCard.iconPath,
            iconWhite: hasWhiteText,
            href: `/use-cases/${slug}/rule`,
          }}
        />
        <article
          data-figma-node="22015:42622"
          className="page-container py-[var(--space-800)]"
        >
          <div className="page-measure">
            <div
              className="use-case-body measure-medium"
              dangerouslySetInnerHTML={{ __html: syntheticPost.htmlContent }}
            />
          </div>
        </article>

        <StoryActions
          ruleHref={`/use-cases/${slug}/rule`}
          readRule={storyActions.readRule}
          createRule={storyActions.createRule}
          filledButtonClass={filledButtonClass}
        />

        <AskOrganizer
          title={askOrganizer.title}
          subtitle={askOrganizer.subtitle}
          buttonText={askOrganizer.buttonText}
          palette="inverse"
          buttonClassName={filledButtonClass}
        />
      </div>
    </>
  );
}
