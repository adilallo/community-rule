import messages from "../messages/en/index";
import type { EnabledPages } from "./pageSwitches";
import { ASK_ORGANIZER_HASH } from "./sharePaths";
import { GOVERNANCE_TEMPLATE_CATALOG } from "./templates/governanceTemplateCatalog";
import {
  getUseCaseDetailEntry,
  USE_CASE_DETAIL_SLUGS,
} from "./useCaseSyntheticPost";

export type SiteMapGroup = {
  id: string;
  title: string;
  links: { href: string; label: string; prefetchOnReach?: boolean }[];
};

/**
 * Everything `/site-map` lists. This list is public, so leave out a page that
 * is kept out of search. Press is the exception: the footer links to it too.
 */
export function buildSiteMapGroups(enabled: EnabledPages): SiteMapGroup[] {
  const { groups, links } = messages.pages.siteMap;
  const { articleOrder, articleTitles } = messages.pages.learn;
  return [
    {
      id: "start-a-rule",
      title: groups.startARule,
      links: [
        { href: "/", label: links.home },
        { href: "/create", label: links.createRule },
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
          prefetchOnReach: true,
        })),
      ],
    },
    {
      id: "write-it-together",
      title: groups.writeItTogether,
      links: [
        { href: "/workshops", label: links.workshops },
        ...(enabled.kit ? [{ href: "/kit", label: links.kit }] : []),
        { href: `/#${ASK_ORGANIZER_HASH}`, label: links.askOrganizer },
      ],
    },
    {
      id: "learn",
      title: groups.learn,
      links: [
        { href: "/learn", label: links.allGuides },
        { href: "/how-it-works", label: links.howItWorks },
        ...articleOrder.map((slug) => ({
          href: `/blog/${slug}`,
          label: articleTitles[slug as keyof typeof articleTitles],
        })),
      ],
    },
    {
      id: "communities",
      title: groups.communities,
      links: [...USE_CASE_DETAIL_SLUGS].reverse().map((slug) => ({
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
        ...(enabled.press ? [{ href: "/press", label: links.press }] : []),
        ...(enabled.privacy
          ? [{ href: "/privacy", label: links.privacy }]
          : []),
        ...(enabled.terms ? [{ href: "/terms", label: links.terms }] : []),
        { href: "/cookies", label: links.cookies },
      ],
    },
  ];
}
