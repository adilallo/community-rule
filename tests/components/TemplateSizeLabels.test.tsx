import { describe, expect, it } from "vitest";
import { screen, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { renderWithProviders } from "../utils/test-utils";
import { GovernanceTemplateGrid } from "../../app/components/sections/GovernanceTemplateGrid";
import { GovernanceTemplateGridSkeleton } from "../../app/components/sections/GovernanceTemplateGrid/GovernanceTemplateGridSkeleton";
import RuleStack from "../../app/components/sections/RuleStack";
import { TemplateReviewCard } from "../../app/components/cards/TemplateReviewCard";
import type { RuleTemplateDto } from "../../lib/create/fetchTemplates";
import { gridEntriesForFullCatalogWithFallback } from "../../lib/templates/templateGridPresentation";

/** The approved sizes, written out so a changed message fails here. */
const APPROVED_SIZES = [
  ["consensus", "Consensus", "For 2 to 12 members"],
  ["consensus-clusters", "Circles", "For 2 or more members"],
  ["solidarity-network", "Solidarity Network", "For 2 or more members"],
  ["sortition-jury", "Sortition (Jury)", "For 13 or more members"],
  ["liquid-democracy", "Liquid Democracy", "For 6 or more members"],
  ["do-ocracy", "Do-ocracy", "For 2 or more members"],
  ["quadratic-governance", "Quadratic Governance", "For 6 or more members"],
  ["federated-clusters", "Federated Clusters", "For 2 or more member groups"],
  ["devolution", "Devolution", "For 1 to 5 members"],
  ["benevolent-dictator", "Benevolent Dictator", "For any size"],
  ["petition", "Petition", "For 6 or more members"],
  ["self-appointed-board", "Self-Appointed Board", "For 13 or more members"],
  ["elected-board", "Elected Board", "For 6 or more members"],
] as const;

const savedTemplate = (slug: string, title: string): RuleTemplateDto => ({
  id: slug,
  slug,
  title,
  category: null,
  description: "Saved description",
  body: { sections: [] },
  sortOrder: 0,
  featured: false,
});

const hrefForTemplate = (slug: string) => `/create/review-template/${slug}`;

describe("template size labels", () => {
  it.each([
    ["the catalog", []],
    [
      "saved templates",
      APPROVED_SIZES.map(([slug, title]) => savedTemplate(slug, title)),
    ],
  ])("prints the approved size on every grid card from %s", (_, templates) => {
    renderWithProviders(
      <GovernanceTemplateGrid
        entries={gridEntriesForFullCatalogWithFallback(templates)}
        hrefForTemplate={hrefForTemplate}
      />,
    );

    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(APPROVED_SIZES.length);
    for (const [slug, title, size] of APPROVED_SIZES) {
      const card = links.find(
        (link) => link.getAttribute("href") === hrefForTemplate(slug),
      );
      expect(card, slug).toBeDefined();
      const line = within(card!).getByText(size);
      expect(line).toHaveClass("text-small-paragraph");
      expect(line.previousElementSibling).toHaveTextContent(title);
    }
  });

  it("leaves the size out of the cards on Home, loading and loaded", () => {
    const entries = gridEntriesForFullCatalogWithFallback([]).slice(0, 4);
    const view = renderWithProviders(
      <RuleStack initialGridEntries={entries} />,
    );
    expect(screen.getByRole("link", { name: /Consensus/ })).toBeInTheDocument();
    for (const [, , size] of APPROVED_SIZES) {
      expect(screen.queryByText(size)).not.toBeInTheDocument();
    }
    view.unmount();

    const rows = (hasSize: boolean) => {
      const shapes = renderWithProviders(
        <GovernanceTemplateGridSkeleton count={1} hasSize={hasSize} />,
      );
      const count = shapes.container.querySelectorAll(".rounded").length;
      shapes.unmount();
      return count;
    };
    expect(rows(false)).toBe(rows(true) - 1);
  });

  it.each(APPROVED_SIZES)(
    "prints the approved size on the %s review card",
    (slug, title, size) => {
      renderWithProviders(
        <TemplateReviewCard template={savedTemplate(slug, title)} size="L" />,
      );
      const line = screen.getByText(size);
      expect(line).toHaveClass("text-small-paragraph");
      expect(line.previousElementSibling).toHaveTextContent(title);
    },
  );
});
