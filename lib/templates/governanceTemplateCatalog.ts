/**
 * Governance template cards aligned with Figma Community-Rule-System node 21764-16435
 * (Card / Rule variants: icon + title + short description + surface color).
 *
 * Each slug is seeded in Prisma and links to `/create/review-template/[slug]`.
 */

export type GovernanceTemplateCatalogEntry = {
  slug: string;
  title: string;
  /**
   * How many members the template suits, printed as a tag on its card. Not
   * derived from `templateFacet.json`: those bands rank templates and cannot
   * say "2 or more" or "member groups".
   */
  size: string;
  description: string;
  /** Tailwind background class — colors from Figma invert/brand surfaces */
  backgroundColor: string;
  /** Path under public/ for getAssetPath() — Figma Asset / Template Mark */
  iconPath: string;
  /**
   * Templates carry no recommendation. Kept so grid card rows stay a
   * stable shape; always treat as false.
   */
  recommended?: boolean;
};

/** SVGs in `public/assets/template-mark/<slug>.svg` (kebab-case slug). */
export function governanceTemplateIconPath(slug: string): string {
  return `assets/template-mark/${slug}.svg`;
}

/**
 * Order matches the Figma stack (top → bottom).
 */
export const GOVERNANCE_TEMPLATE_CATALOG: GovernanceTemplateCatalogEntry[] = [
  {
    slug: "consensus",
    title: "Consensus",
    size: "For 2 to 12 members",
    description:
      "Members decide big questions together. A proposal passes when no member blocks it.",
    backgroundColor: "bg-[var(--color-surface-invert-positive-secondary)]",
    iconPath: governanceTemplateIconPath("consensus"),
  },
  {
    slug: "consensus-clusters",
    title: "Circles",
    size: "For 2 or more members",
    description:
      "Small circles decide the work in their own area. A council of their delegates settles what crosses between them.",
    backgroundColor: "bg-[var(--color-surface-invert-brand-teal)]",
    iconPath: governanceTemplateIconPath("consensus-clusters"),
  },
  {
    slug: "solidarity-network",
    title: "Solidarity Network",
    size: "For 2 or more members",
    description:
      "Each cell decides for itself. A hub passes resources between cells and gives none of them orders.",
    backgroundColor: "bg-[var(--color-surface-invert-positive-primary)]",
    iconPath: governanceTemplateIconPath("solidarity-network"),
  },
  {
    slug: "sortition-jury",
    title: "Sortition (Jury)",
    size: "For 13 or more members",
    description:
      "Members draw names by lot to seat a short-term panel that decides for everyone.",
    backgroundColor: "bg-[var(--color-surface-invert-brand-lavender)]",
    iconPath: governanceTemplateIconPath("sortition-jury"),
  },
  {
    slug: "liquid-democracy",
    title: "Liquid Democracy",
    size: "For 6 or more members",
    description:
      "Members vote on each question themselves or hand their vote to another member one topic at a time.",
    backgroundColor: "bg-[var(--color-surface-invert-brand-kiwi)]",
    iconPath: governanceTemplateIconPath("liquid-democracy"),
  },
  {
    slug: "do-ocracy",
    title: "Do-ocracy",
    size: "For 2 or more members",
    description:
      "Whoever does the work decides how it gets done.",
    backgroundColor: "bg-[var(--color-surface-invert-brand-royal)]",
    iconPath: governanceTemplateIconPath("do-ocracy"),
  },
  {
    slug: "quadratic-governance",
    title: "Quadratic Governance",
    size: "For 6 or more members",
    description:
      "Each member gets a budget of votes. A second vote on one question costs four. A majority cannot easily outvote a minority that cares more.",
    backgroundColor: "bg-[var(--color-surface-invert-brand-secondary)]",
    iconPath: governanceTemplateIconPath("quadratic-governance"),
  },
  {
    slug: "federated-clusters",
    title: "Federated Clusters",
    size: "For 2 or more member groups",
    description:
      "Member groups share a name and a charter. Each writes its own rules.",
    backgroundColor: "bg-[var(--color-surface-invert-brand-primary)]",
    iconPath: governanceTemplateIconPath("federated-clusters"),
  },
  {
    slug: "devolution",
    title: "Devolution",
    size: "For 1 to 5 members",
    description:
      "One person decides at first. A board takes over next and then the whole community decides.",
    backgroundColor: "bg-[var(--color-surface-invert-negative-secondary)]",
    iconPath: governanceTemplateIconPath("devolution"),
  },
  {
    slug: "benevolent-dictator",
    title: "Benevolent Dictator",
    size: "For any size",
    description:
      "One person decides, with a review each year. When it ends a majority picks the next way to decide.",
    backgroundColor: "bg-[var(--color-surface-invert-negative-primary)]",
    iconPath: governanceTemplateIconPath("benevolent-dictator"),
  },
  {
    slug: "petition",
    title: "Petition",
    size: "For 6 or more members",
    description:
      "Any member can propose a change to the Rule. If enough members sign it, every member votes on it.",
    backgroundColor: "bg-[var(--color-surface-invert-brand-teal)]",
    iconPath: governanceTemplateIconPath("petition"),
  },
  {
    slug: "self-appointed-board",
    title: "Self-Appointed Board",
    size: "For 13 or more members",
    description:
      "The board chooses its own new members. Members cannot vote it out.",
    backgroundColor: "bg-[var(--color-surface-invert-brand-rust)]",
    iconPath: governanceTemplateIconPath("self-appointed-board"),
  },
  {
    slug: "elected-board",
    title: "Elected Board",
    size: "For 6 or more members",
    description:
      "Members elect a board for a set term. The board sets policy until the next election.",
    backgroundColor: "bg-[var(--color-surface-invert-warning-secondary)]",
    iconPath: governanceTemplateIconPath("elected-board"),
  },
];

const bySlug = new Map(
  GOVERNANCE_TEMPLATE_CATALOG.map((e) => [e.slug, e] as const),
);

/**
 * Order for the home “Popular templates” row (four cards).
 * Figma Section/RuleStack [22083:855584](https://www.figma.com/design/agv0VBLiBlcnSAaiAORgPR/Community-Rule-System?node-id=22083-855584).
 */
export const GOVERNANCE_TEMPLATE_HOME_SLUGS: readonly string[] = [
  "consensus",
  "do-ocracy",
  "devolution",
  "solidarity-network",
];

export function getGovernanceTemplatesForHome(): GovernanceTemplateCatalogEntry[] {
  return GOVERNANCE_TEMPLATE_HOME_SLUGS.map((slug) => {
    const e = bySlug.get(slug);
    if (!e) {
      throw new Error(`governanceTemplateCatalog: missing slug "${slug}"`);
    }
    return e;
  });
}

export function getGovernanceTemplateCatalogEntry(
  slug: string,
): GovernanceTemplateCatalogEntry | undefined {
  return bySlug.get(slug);
}

/**
 * Title and description for a template review document. A saved row wins;
 * otherwise the static catalog. Unknown slugs return null so the page can
 * fall back to the create-flow title.
 */
export function templateReviewDocument(
  slug: string,
  db: { title?: string | null; description?: string | null } | null,
): { title: string; description: string } | null {
  const catalog = bySlug.get(slug);
  const title = db?.title?.trim() || catalog?.title;
  if (!title) return null;
  return {
    title,
    description: db?.description?.trim() || catalog?.description || "",
  };
}
