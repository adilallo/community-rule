/**
 * Figma: "How Community Rule works" (22078:806964)
 * https://www.figma.com/design/agv0VBLiBlcnSAaiAORgPR/Community-Rule-System?node-id=22078-806964
 */
import type { Metadata } from "next";
import dynamic from "next/dynamic";
import messages from "../../../messages/en/index";
import { getRelatedBlogPosts } from "../../../lib/content";
import { getRequestSiteOrigin } from "../../../lib/requestSiteOrigin";
import { absoluteSiteUrl, routeMetadata } from "../../../lib/siteMetadata";
import { HOW_IT_WORKS_SIX_THINGS_ID } from "../../../lib/sharePaths";
import FaqAccordion from "../../components/sections/Accordion";
import AskOrganizer from "../../components/sections/AskOrganizer";
import GuideCost from "./_components/GuideCost";
import GuideHero from "./_components/GuideHero";
import { AgreeStep, SketchStep, TalkStep } from "./_components/GuideSteps";
import SmallestRoomText from "./_components/SmallestRoomText";

const PATH = "/how-it-works";

const RelatedArticles = dynamic(
  () => import("../../components/sections/RelatedArticles"),
  {
    loading: () => (
      <section className="py-[var(--space-800)] min-h-[400px]" />
    ),
    ssr: true,
  },
);

export function generateMetadata(): Metadata {
  const meta = messages.metadata.howItWorks;
  const title = `${meta.title} | ${messages.metadata.siteName}`;

  return routeMetadata(PATH, {
    title: { absolute: title },
    description: meta.description,
    keywords: meta.keywords,
    openGraph: {
      title,
      description: meta.description,
      type: "website",
      siteName: messages.metadata.siteName,
    },
    twitter: { title },
  });
}

export default async function HowItWorksPage() {
  const origin = await getRequestSiteOrigin();
  const page = messages.pages.howItWorks;
  const pageUrl = absoluteSiteUrl(PATH, origin);

  const { articleTitles, articleSummaries } = messages.pages.learn as {
    articleTitles: Record<string, string>;
    articleSummaries: Record<string, string>;
  };
  const relatedPosts = getRelatedBlogPosts(
    "",
    page.relatedSlugs,
    3,
  ).map((post) => ({
    ...post,
    frontmatter: {
      ...post.frontmatter,
      title: articleTitles[post.slug] ?? post.frontmatter.title,
      description:
        articleSummaries[post.slug] ?? post.frontmatter.description,
    },
  }));

  const askOrganizerData = {
    title: messages.pages.home.askOrganizer.title,
    subtitle: messages.pages.home.askOrganizer.subtitle,
    buttonText: messages.pages.home.askOrganizer.buttonText,
  };

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: page.hero.title,
    description: messages.metadata.howItWorks.description,
    url: pageUrl,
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
        name: page.hero.title,
        item: pageUrl,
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

      <GuideHero />
      <SketchStep />
      <TalkStep />
      <AgreeStep />
      <GuideCost />
      <FaqAccordion
        id={HOW_IT_WORKS_SIX_THINGS_ID}
        layout="split"
        title={page.sixThings.title}
        lead={page.sixThings.lead}
        items={page.sixThings.items.map((item, index) =>
          index === 0
            ? { ...item, answer: <SmallestRoomText text={item.answer} /> }
            : item,
        )}
      />
      <FaqAccordion
        layout="split"
        firstOpen={false}
        title={page.stuck.title}
        lead={page.stuck.lead}
        items={page.stuck.items}
      />
      <RelatedArticles
        relatedPosts={relatedPosts}
        currentPostSlug={PATH}
        heading={page.relatedArticles.title}
      />
      <AskOrganizer {...askOrganizerData} />
    </>
  );
}
