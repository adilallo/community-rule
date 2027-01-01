import "@testing-library/jest-dom/vitest";
import type { ComponentProps, ReactElement } from "react";
import { fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import NotFoundSection from "../../../app/components/sections/NotFoundSection";
import { GovernanceTemplateGrid } from "../../../app/components/sections/GovernanceTemplateGrid";
import TemplatesPageClient from "../../../app/(marketing)/templates/TemplatesPageClient";
import SiteMapPage from "../../../app/(marketing)/site-map/page";
import { GOVERNANCE_TEMPLATE_CATALOG } from "../../../lib/templates/governanceTemplateCatalog";
import { renderWithProviders as render } from "../../utils/test-utils";

vi.mock("next/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/server")>()),
  connection: async () => undefined,
}));

// `data-prefetch` is what the real link decides on: "false" never fetches,
// "auto" fetches as soon as the link is in view.
vi.mock("next/link", () => ({
  default: ({
    prefetch,
    children,
    ...rest
  }: ComponentProps<"a"> & {
    prefetch?: boolean | null;
  }) => (
    <a {...rest} data-prefetch={String(prefetch ?? "auto")}>
      {children}
    </a>
  ),
}));

const TEMPLATE = '[href^="/create/review-template/"]';

function templateLinks(): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>(`a${TEMPLATE}`)];
}

const fetching = () =>
  templateLinks().filter((link) => link.dataset.prefetch !== "false");

const PAGES: [string, number, () => Promise<ReactElement> | ReactElement][] = [
  [
    "/templates",
    GOVERNANCE_TEMPLATE_CATALOG.length,
    () => (
      <TemplatesPageClient initialGridEntries={GOVERNANCE_TEMPLATE_CATALOG} />
    ),
  ],
  ["page not found", 4, () => <NotFoundSection />],
  ["/site-map", GOVERNANCE_TEMPLATE_CATALOG.length, () => SiteMapPage()],
];

describe.each(PAGES)("template links on %s", (_page, count, draw) => {
  beforeEach(async () => {
    render(await draw());
  });

  it("fetch nothing while they are only in view", () => {
    expect(templateLinks()).toHaveLength(count);
    expect(fetching()).toEqual([]);
  });

  it("fetch the one a pointer or finger is on", () => {
    const link = templateLinks()[1];
    fireEvent.pointerEnter(link);
    expect(fetching()).toEqual([link]);
  });

  it("fetch the one that has the focus", async () => {
    const user = userEvent.setup();
    while (!document.activeElement?.matches(TEMPLATE)) await user.tab();
    expect(fetching()).toEqual([document.activeElement]);
  });
});

it("leaves the other links on the site map as they are", async () => {
  render(await SiteMapPage());
  const others = [...document.querySelectorAll<HTMLElement>("a")].filter(
    (link) => !link.matches(TEMPLATE),
  );
  expect(others.length).toBeGreaterThan(20);
  expect(new Set(others.map((link) => link.dataset.prefetch))).toEqual(
    new Set(["auto"]),
  );
});

it("leaves a grid alone that does not ask for it", () => {
  render(
    <GovernanceTemplateGrid
      entries={GOVERNANCE_TEMPLATE_CATALOG}
      hrefForTemplate={(slug) => `/create/review-template/${slug}`}
    />,
  );
  expect(fetching()).toHaveLength(GOVERNANCE_TEMPLATE_CATALOG.length);
});
