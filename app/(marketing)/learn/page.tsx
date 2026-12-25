import type { Metadata } from "next";
import Link from "next/link";
import messages from "../../../messages/en/index";
import { getAllBlogPosts, type BlogPost } from "../../../lib/content";
import { isPageEnabled } from "../../../lib/pageSwitches";
import { routeMetadata } from "../../../lib/siteMetadata";
import PageHeader from "../../components/type/PageHeader";
import CaseStudy from "../../components/cards/CaseStudy";
import UseCasesOrgs from "../../components/sections/UseCasesOrgs";
import Groups from "../../components/sections/Groups";
import type { GroupsItem } from "../../components/sections/Groups";
import TripleStep from "../../components/type/TripleStep";
import Button from "../../components/buttons/Button";
import ContentLockup from "../../components/type/ContentLockup";
import ContentThumbnailTemplate from "../../components/content/ContentThumbnailTemplate";
import TripleTextBlock from "../../components/type/TripleTextBlock";
import type { TripleTextBlockColumn } from "../../components/type/TripleTextBlock";
import FaqAccordion from "../../components/sections/Accordion";
import AskOrganizer from "../../components/sections/AskOrganizer";
import LearnHeaderButtons from "./_components/LearnHeaderButtons";
import WorkerCoopMark from "../../../public/assets/vector/worker-coop.svg";
import MutualAidMark from "../../../public/assets/vector/mutual-aid.svg";
import OpenSourceMark from "../../../public/assets/vector/open-source.svg";
import DaoMark from "../../../public/assets/vector/dao.svg";

/**
 * Figma: "Learn" (22083:854797). Use-cases index sections, the guides, and
 * the FAQ share this page. Pilot stories stay at /use-cases/[slug].
 */

export const metadata: Metadata = routeMetadata("/learn", {
  title: messages.metadata.learn.title,
  description: messages.metadata.learn.description,
});

const CASE_STUDY_TILE_RADIUS_CLASS = "rounded-[23.093px]";

/** Figma card grid: 1 column below 640, 2 from 640, 3 from 1024, 4 from 1440. */
const ARTICLE_GRID_CLASS = [
  "mx-auto flex max-w-[1440px] flex-col gap-[var(--space-050)] md:page-margins",
  "md:flex-row md:flex-wrap md:justify-center md:gap-x-[var(--space-600)] md:gap-y-[var(--space-400)]",
  "md:py-[var(--space-600)] lg:gap-y-[var(--space-600)] lg:pt-[var(--space-1200)] lg:pb-[80px]",
  "[&>*]:min-w-0 [&>*]:w-full",
  "md:[&>*]:w-[calc((100%-var(--space-600))/2)]",
  "lg:[&>*]:w-[calc((100%-2*var(--space-600))/3)]",
].join(" ");

const GUIDE_TAG_SRC = "/content/blog/how-communityrule-works-tag.svg";

const CASE_STUDY_LINK_CLASS = [
  CASE_STUDY_TILE_RADIUS_CLASS,
  "block max-w-full cursor-pointer outline-none transition-[opacity,transform] duration-200",
  "hover:opacity-95",
  "focus-visible:shadow-[var(--shadow-focus-default)]",
  "active:scale-[0.98]",
].join(" ");

const GROUP_MARKS = [
  WorkerCoopMark,
  MutualAidMark,
  OpenSourceMark,
  DaoMark,
] as const;

function asArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? value : [];
}

export default function LearnPage() {
  const page = messages.pages.learn;
  const summaries = page.articleSummaries as Record<string, string>;
  const titles = page.articleTitles as Record<string, string>;

  const groupItems: GroupsItem[] = page.groups.items.map((item, index) => {
    const Mark = GROUP_MARKS[index] ?? GROUP_MARKS[0];
    return {
      ...item,
      icon: (
        <Mark
          aria-hidden
          className="block size-9 shrink-0"
          width={36}
          height={36}
        />
      ),
    };
  });

  const postsBySlug = new Map(
    getAllBlogPosts().map((post) => [post.slug, post]),
  );
  const guidePost: BlogPost = {
    slug: "how-communityrule-works",
    frontmatter: {
      title: page.guideCard.title,
      description: page.guideCard.summary,
      author: page.guideCard.author,
      date: "2027-02-18",
      thumbnail: {
        vertical: "how-communityrule-works-team-rule-vertical.webp",
        horizontal: "how-communityrule-works-team-rule-horizontal.webp",
      },
    },
    content: "",
    htmlContent: "",
    filePath: "messages/en/pages/learn.json#guideCard",
    lastModified: new Date("2027-02-18"),
  };
  const articlePosts = page.articleOrder.flatMap((slug) => {
    const post = postsBySlug.get(slug);
    if (!post) return [];
    const summary = summaries[slug];
    const title = titles[slug];
    const nextDescription =
      summary && summary !== post.frontmatter.description
        ? summary
        : post.frontmatter.description;
    const nextTitle =
      title && title !== post.frontmatter.title ? title : post.frontmatter.title;
    if (
      nextDescription === post.frontmatter.description &&
      nextTitle === post.frontmatter.title
    ) {
      return [post];
    }
    return [
      {
        ...post,
        frontmatter: {
          ...post.frontmatter,
          title: nextTitle,
          description: nextDescription,
        },
      },
    ];
  });

  const caseStudyLinks = page.caseStudyTiles.links;
  const caseStudySurfaces = ["lavender", "neutral", "rose"] as const;
  const caseStudyAlts = [
    page.caseStudyTiles.mutualAidColoradoAlt,
    page.caseStudyTiles.foodNotBombsAlt,
    page.caseStudyTiles.boulderStreetMedicsAlt,
  ];

  return (
    <div className="min-h-screen bg-[var(--color-surface-default-primary)]">
      <PageHeader
        title={page.pageHeader.title}
        headingAlign="center"
        sectionMinimal
        singleLineTitleFromLg
        actions={
          <LearnHeaderButtons
            guideText={page.pageHeader.guideText}
            guideHref={page.contentLockup.ctaHref}
            askText={page.pageHeader.askText}
          />
        }
      />

      <UseCasesOrgs>
        {caseStudySurfaces.map((surface, index) => {
          const link = caseStudyLinks[index];
          const card = (
            <CaseStudy surface={surface} imageAlt={caseStudyAlts[index]} />
          );
          if (!link?.href) {
            return <div key={surface}>{card}</div>;
          }
          return (
            <Link
              key={surface}
              href={link.href}
              aria-label={link.ariaLabel}
              className={CASE_STUDY_LINK_CLASS}
            >
              {card}
            </Link>
          );
        })}
      </UseCasesOrgs>

      <Groups title={page.groups.title} items={groupItems} />

      <TripleStep
        heading={page.tripleStep.heading}
        steps={asArray<{
          title: string;
          body: string;
          bodyWithoutKit?: string;
        }>(page.tripleStep.steps).map(({ title, body, bodyWithoutKit }) => ({
          title,
          body: isPageEnabled("kit") ? body : (bodyWithoutKit ?? body),
        }))}
        ctaText={page.tripleStep.ctaText}
        ctaHref={page.tripleStep.ctaHref}
      />

      <div className="page-container pt-[56px] pb-[var(--space-600)] md:pb-0 lg:pt-[80px]">
        <ContentLockup
          title={page.contentLockup.title}
          subtitle={page.contentLockup.subtitle}
          variant="learn"
          alignment="left"
          headingLevel="h2"
          buttons={
            <Button href={page.contentLockup.ctaHref} size="large">
              {page.contentLockup.ctaText}
            </Button>
          }
        />
      </div>

      <div
        data-testid="learn-article-grid"
        className={ARTICLE_GRID_CLASS}
      >
        <ContentThumbnailTemplate
          post={guidePost}
          variant="responsive"
          href={page.guideCard.href}
          dateLabel={page.guideCard.date}
          leadingImageSrc={GUIDE_TAG_SRC}
          leadingImageAlt=""
        />
        {articlePosts.map((post) => (
          <ContentThumbnailTemplate
            key={post.slug}
            post={post}
            variant="responsive"
            showByline={false}
            leadingImageAlt=""
          />
        ))}
      </div>

      <TripleTextBlock
        title={page.tripleTextBlock.title}
        ctaText={page.tripleTextBlock.ctaText}
        ctaHref={page.tripleTextBlock.ctaHref}
        columns={asArray<TripleTextBlockColumn>(page.tripleTextBlock.columns)}
      />

      <FaqAccordion id="faq" title={page.faq.title} items={page.faq.items} />

      <section className="bg-[var(--color-surface-default-primary)]">
        <AskOrganizer
          title={page.askOrganizer.title}
          subtitle={page.askOrganizer.subtitle}
          buttonText={page.askOrganizer.buttonText}
        />
      </section>
    </div>
  );
}
