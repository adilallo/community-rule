import { describe, expect, it } from "vitest";
import type { RuleTemplateDto } from "../../lib/create/fetchTemplates";
import { gridEntriesForFullCatalogWithFallback } from "../../lib/templates/templateGridPresentation";

/** Figma: Templates (22142:898446). */
const FIGMA_ORDER = [
  "Consensus",
  "Do-ocracy",
  "Devolution",
  "Quadratic Governance",
  "Circles",
  "Solidarity Network",
  "Liquid Democracy",
  "Sortition (Jury)",
  "Benevolent Dictator",
  "Petition",
  "Self-Appointed Board",
  "Federated Clusters",
  "Elected Board",
];

function saved(
  slug: string,
  title: string,
  sortOrder: number,
  featured = false,
): RuleTemplateDto {
  return {
    id: slug,
    slug,
    title,
    category: null,
    description: null,
    body: null,
    sortOrder,
    featured,
  };
}

describe("full template list order", () => {
  it("follows the Templates frame when nothing is saved", () => {
    expect(
      gridEntriesForFullCatalogWithFallback([]).map((entry) => entry.title),
    ).toEqual(FIGMA_ORDER);
  });

  it("follows the Templates frame whatever order the rows were saved in", () => {
    const rows = gridEntriesForFullCatalogWithFallback([]).map(
      (entry, index, all) =>
        saved(entry.slug, entry.title, all.length - index, index % 3 === 1),
    );
    expect(
      gridEntriesForFullCatalogWithFallback(rows).map((entry) => entry.title),
    ).toEqual(FIGMA_ORDER);
  });

  it("puts a saved template the frame does not draw last", () => {
    const rows = [
      saved("new-b", "New B", 2, true),
      saved("new-a", "New A", 1),
      saved("elected-board", "Elected Board", 99),
    ];
    expect(
      gridEntriesForFullCatalogWithFallback(rows).map((entry) => entry.title),
    ).toEqual(["Elected Board", "New A", "New B"]);
  });
});
