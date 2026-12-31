/**
 * Figma: "Press / Breakpoint=1024+, State=Embargoed" (24810:39764)
 * https://www.figma.com/design/agv0VBLiBlcnSAaiAORgPR/Community-Rule-System?node-id=24810-39764
 *
 * The embargo notice and its dates stay off, and the page stays out of search
 * and `lib/publicSitemap.ts`, until the last of its facts is settled.
 */
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import messages from "../../../messages/en/index";
import { isPageEnabled } from "../../../lib/pageSwitches";
import { getRequestSiteOrigin } from "../../../lib/requestSiteOrigin";
import {
  absoluteSiteUrl,
  NO_INDEX_ROBOTS,
  routeMetadata,
} from "../../../lib/siteMetadata";
import { WORKSHOP_SIGNUP_ANCHOR_ID } from "../../../lib/workshopSignup";
import SectionBar from "../../components/navigation/SectionBar";
import FaqAccordion from "../../components/sections/Accordion";
import FourQuestions from "../../components/sections/FourQuestions";
import QuoteBlock from "../../components/sections/QuoteBlock";
import WhoRunsIt from "../../components/sections/WhoRunsIt";
import PressClosing from "./_components/PressClosing";
import PressContactLine from "./_components/PressContactLine";
import PressFacts from "./_components/PressFacts";
import PressHeader from "./_components/PressHeader";
import PressImages from "./_components/PressImages";
import PressStories from "./_components/PressStories";
import PressZine from "./_components/PressZine";

const PATH = "/press";

const { pages } = messages;
const SECTIONS = [
  { id: "press-release-title", label: pages.press.release.title },
  { id: "press-stories-title", label: pages.press.stories.title },
  {
    id: "about-four-questions-heading",
    label: pages.about.fourQuestions.heading,
  },
  { id: "press-people", label: pages.press.people.title },
  { id: "press-images-title", label: pages.press.images.title },
  { id: "press-zine-title", label: pages.press.zine.title },
  { id: "press-questions", label: pages.press.questions.title },
  { id: "press-closing-title", label: pages.press.closing.title },
];

export function generateMetadata(): Metadata {
  if (!isPageEnabled("press")) notFound();
  const meta = messages.metadata.press;
  return routeMetadata(PATH, {
    title: meta.title,
    description: meta.description,
    keywords: meta.keywords,
    robots: NO_INDEX_ROBOTS,
    openGraph: {
      title: meta.title,
      description: meta.description,
      type: "website",
      siteName: messages.metadata.siteName,
    },
  });
}

export default async function PressPage() {
  if (!isPageEnabled("press")) notFound();
  const origin = await getRequestSiteOrigin();
  const page = messages.pages.press;
  const [nathan, dani] = pages.workshops.whoRunsIt.people;

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: page.header.title,
    description: messages.metadata.press.description,
    url: absoluteSiteUrl(PATH, origin),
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
        name: page.header.title,
        item: absoluteSiteUrl(PATH, origin),
      },
    ],
  };

  return (
    <div className="min-h-screen bg-black">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbData) }}
      />
      <PressHeader />
      <SectionBar sections={SECTIONS} />
      <PressFacts />
      <PressStories />
      <FourQuestions hasStats={false} />
      <QuoteBlock />
      <div id="press-people" className="scroll-mt-14">
        <WhoRunsIt
          title={page.people.title}
          buttonHref={`/workshops#${WORKSHOP_SIGNUP_ANCHOR_ID}`}
          people={[nathan, page.people.andy, dani]}
          isShapeLeft
        />
      </div>
      <PressImages />
      <PressZine />
      <FaqAccordion
        id="press-questions"
        title={page.questions.title}
        items={page.questions.items.map((item) => ({
          title: item.title,
          answer: item.answer.includes("{email}") ? (
            <PressContactLine line={item.answer} />
          ) : (
            item.answer
          ),
        }))}
      />
      <PressClosing />
    </div>
  );
}
