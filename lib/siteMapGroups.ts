import messages from "../messages/en/index";
import { ASK_ORGANIZER_HASH } from "./sharePaths";
import { GOVERNANCE_TEMPLATE_CATALOG } from "./templates/governanceTemplateCatalog";
import {
  getUseCaseDetailEntry,
  USE_CASE_DETAIL_SLUGS,
} from "./useCaseSyntheticPost";

export type SiteMapGroup = {
  id: string;
  title: string;
  links: { href: string; label: string }[];
};

/**
 * Everything `/site-map` lists. Leave out a page that is kept out of search:
 * this list is public.
 */
export function buildSiteMapGroups(options: {
  privacyEnabled: boolean;
}): SiteMapGroup[] {
  const { groups, links } = messages.pages.siteMap;
  const { articleOrder, articleTitles } = messages.pages.learn;
  return [
    {
      id: "start-a-rule",
      title: groups.startARule,
      links: [
        { href: "/create", label: links.createRule },
        { href: "/how-it-works", label: links.howItWorks },
        { href: "/login", label: links.logIn },
      ],
    },
    {
      id: "templates",
      title: groups.templates,
      links: [
        { href: "/templates", label: links.allTemplates },
        ...GOVERNANCE_TEMPLATE_CATALOG.map(({ slug, title }) => ({
          href: `/create/review-template/${slug}`,
          label: title,
        })),
      ],
    },
    {
      id: "write-it-together",
      title: groups.writeItTogether,
      links: [
        { href: "/workshops", label: links.workshops },
        { href: "/kit", label: links.kit },
      ],
    },
    {
      id: "learn",
      title: groups.learn,
      links: [
        { href: "/learn", label: links.learn },
        ...articleOrder.map((slug) => ({
          href: `/blog/${slug}`,
          label: articleTitles[slug as keyof typeof articleTitles],
        })),
        { href: "/learn#faq", label: links.faq },
      ],
    },
    {
      id: "communities",
      title: groups.communities,
      links: USE_CASE_DETAIL_SLUGS.map((slug) => ({
        href: `/use-cases/${slug}`,
        label: getUseCaseDetailEntry(slug, messages.pages.useCasesDetail)
          .ruleCard.title,
      })),
    },
    {
      id: "about",
      title: groups.about,
      links: [
        { href: "/about", label: links.about },
        { href: `/#${ASK_ORGANIZER_HASH}`, label: links.askOrganizer },
        ...(options.privacyEnabled
          ? [{ href: "/privacy", label: links.privacy }]
          : []),
        { href: "/terms", label: links.terms },
        { href: "/cookies", label: links.cookies },
      ],
    },
  ];
}
