import type { RuleTemplateDto } from "../create/fetchTemplates";
import { templateSummaryFromBody } from "../create/templateReviewMapping";
import type { GovernanceTemplateCatalogEntry } from "./governanceTemplateCatalog";
import {
  GOVERNANCE_TEMPLATE_CATALOG,
  getGovernanceTemplateCatalogEntry,
  governanceTemplateIconPath,
} from "./governanceTemplateCatalog";

/** Matches TemplateReviewCard when slug is absent from the Figma catalog. */
export const TEMPLATE_GRID_FALLBACK_PRESENTATION = {
  iconPath: governanceTemplateIconPath("consensus"),
  backgroundColor: "bg-[var(--color-surface-invert-brand-teal)]",
  recommended: false,
} as const;

/** `size` is missing only for a saved template the catalog does not list. */
export type TemplateGridCardEntry = Omit<
  GovernanceTemplateCatalogEntry,
  "size" | "about" | "goodFor"
> & { size?: string };

function presentationForSlug(slug: string): Pick<
  GovernanceTemplateCatalogEntry,
  "iconPath" | "backgroundColor" | "recommended"
> & { size?: string } {
  const catalog = getGovernanceTemplateCatalogEntry(slug);
  if (catalog) {
    return {
      iconPath: catalog.iconPath,
      backgroundColor: catalog.backgroundColor,
      recommended: false,
      size: catalog.size,
    };
  }
  return TEMPLATE_GRID_FALLBACK_PRESENTATION;
}

/**
 * One grid card: API copy + Figma icon/surface from catalog (or fallback).
 */
export function ruleTemplateToGridEntry(template: RuleTemplateDto): TemplateGridCardEntry {
  const pres = presentationForSlug(template.slug);
  const description = templateSummaryFromBody(template.description, template.body);
  return {
    slug: template.slug,
    title: template.title,
    description,
    iconPath: pres.iconPath,
    backgroundColor: pres.backgroundColor,
    recommended: false,
    size: pres.size,
  };
}

const bySlug = (templates: RuleTemplateDto[]) =>
  new Map(templates.map((t) => [t.slug, t] as const));

/**
 * Home row: prefer API row per slug; if missing, use static Figma catalog entry.
 */
export function gridEntriesForSlugOrderWithCatalogFallback(
  templates: RuleTemplateDto[],
  slugOrder: readonly string[],
): TemplateGridCardEntry[] {
  const map = bySlug(templates);
  const out: TemplateGridCardEntry[] = [];
  for (const slug of slugOrder) {
    const t = map.get(slug);
    if (t) {
      out.push(ruleTemplateToGridEntry(t));
      continue;
    }
    const cat = getGovernanceTemplateCatalogEntry(slug);
    if (cat) out.push(cat);
  }
  return out;
}

const catalogPosition = new Map(
  GOVERNANCE_TEMPLATE_CATALOG.map((entry, index) => [entry.slug, index] as const),
);

/**
 * Full templates index in catalog order. A saved template the catalog does not
 * list goes last, by `sortOrder` and then title.
 */
export function gridEntriesForFullCatalog(templates: RuleTemplateDto[]): TemplateGridCardEntry[] {
  const position = (t: RuleTemplateDto) =>
    catalogPosition.get(t.slug) ?? GOVERNANCE_TEMPLATE_CATALOG.length;
  const withSort = [...templates].sort((a, b) => {
    const byCatalog = position(a) - position(b);
    if (byCatalog !== 0) return byCatalog;
    if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
    return a.title.localeCompare(b.title);
  });
  return withSort.map(ruleTemplateToGridEntry);
}

/**
 * Marketing `/templates`: saved templates when there are any, otherwise the static catalog.
 */
export function gridEntriesForFullCatalogWithFallback(
  templates: RuleTemplateDto[],
): TemplateGridCardEntry[] {
  if (templates.length === 0) {
    return [...GOVERNANCE_TEMPLATE_CATALOG];
  }
  return gridEntriesForFullCatalog(templates);
}
