/**
 * Governance template cards aligned with Figma Community-Rule-System node 21764-16435
 * (Card / Rule variants: icon + title + short description + surface color).
 *
 * Each slug is seeded in Prisma and links to `/create/review-template/[slug]`.
 */

import templatesMessages from "../../messages/en/pages/templates.json";

const cardCopy = templatesMessages.cards;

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
  /** When the template works, when it gets hard and who uses it. */
  about: string;
  goodFor: string;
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
 * Every full list of templates shows them in this order. Figma: Templates
 * (22142:898446), left to right, top to bottom.
 */
export const GOVERNANCE_TEMPLATE_CATALOG: GovernanceTemplateCatalogEntry[] = [
  {
    slug: "consensus",
    title: "Consensus",
    ...cardCopy.consensus,
    backgroundColor: "bg-[var(--color-surface-invert-positive-secondary)]",
    iconPath: governanceTemplateIconPath("consensus"),
  },
  {
    slug: "do-ocracy",
    title: "Do-ocracy",
    ...cardCopy["do-ocracy"],
    backgroundColor: "bg-[var(--color-surface-invert-brand-royal)]",
    iconPath: governanceTemplateIconPath("do-ocracy"),
  },
  {
    slug: "devolution",
    title: "Devolution",
    ...cardCopy.devolution,
    backgroundColor: "bg-[var(--color-surface-invert-negative-secondary)]",
    iconPath: governanceTemplateIconPath("devolution"),
  },
  {
    slug: "quadratic-governance",
    title: "Quadratic Governance",
    ...cardCopy["quadratic-governance"],
    backgroundColor: "bg-[var(--color-surface-invert-brand-secondary)]",
    iconPath: governanceTemplateIconPath("quadratic-governance"),
  },
  {
    slug: "consensus-clusters",
    title: "Circles",
    ...cardCopy["consensus-clusters"],
    backgroundColor: "bg-[var(--color-surface-invert-brand-teal)]",
    iconPath: governanceTemplateIconPath("consensus-clusters"),
  },
  {
    slug: "solidarity-network",
    title: "Solidarity Network",
    ...cardCopy["solidarity-network"],
    backgroundColor: "bg-[var(--color-surface-invert-positive-primary)]",
    iconPath: governanceTemplateIconPath("solidarity-network"),
  },
  {
    slug: "liquid-democracy",
    title: "Liquid Democracy",
    ...cardCopy["liquid-democracy"],
    backgroundColor: "bg-[var(--color-surface-invert-brand-kiwi)]",
    iconPath: governanceTemplateIconPath("liquid-democracy"),
  },
  {
    slug: "sortition-jury",
    title: "Sortition (Jury)",
    ...cardCopy["sortition-jury"],
    backgroundColor: "bg-[var(--color-surface-invert-brand-lavender)]",
    iconPath: governanceTemplateIconPath("sortition-jury"),
  },
  {
    slug: "benevolent-dictator",
    title: "Benevolent Dictator",
    ...cardCopy["benevolent-dictator"],
    backgroundColor: "bg-[var(--color-surface-invert-negative-primary)]",
    iconPath: governanceTemplateIconPath("benevolent-dictator"),
  },
  {
    slug: "petition",
    title: "Petition",
    ...cardCopy.petition,
    backgroundColor: "bg-[var(--color-surface-invert-brand-teal)]",
    iconPath: governanceTemplateIconPath("petition"),
  },
  {
    slug: "self-appointed-board",
    title: "Self-Appointed Board",
    ...cardCopy["self-appointed-board"],
    backgroundColor: "bg-[var(--color-surface-invert-brand-rust)]",
    iconPath: governanceTemplateIconPath("self-appointed-board"),
  },
  {
    slug: "federated-clusters",
    title: "Federated Clusters",
    ...cardCopy["federated-clusters"],
    backgroundColor: "bg-[var(--color-surface-invert-brand-primary)]",
    iconPath: governanceTemplateIconPath("federated-clusters"),
  },
  {
    slug: "elected-board",
    title: "Elected Board",
    ...cardCopy["elected-board"],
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
