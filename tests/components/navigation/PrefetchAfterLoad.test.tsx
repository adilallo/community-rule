import type { ReactElement } from "react";
import { fireEvent } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import NotFoundSection from "../../../app/components/sections/NotFoundSection";
import PrefetchAfterLoad from "../../../app/components/navigation/PrefetchAfterLoad";
import TemplatesPageClient from "../../../app/(marketing)/templates/TemplatesPageClient";
import SiteMapPage from "../../../app/(marketing)/site-map/page";
import { GOVERNANCE_TEMPLATE_CATALOG } from "../../../lib/templates/governanceTemplateCatalog";
import { testRouter } from "../../mocks/navigation";
import { renderWithProviders as render } from "../../utils/test-utils";

vi.mock("next/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/server")>()),
  connection: async () => undefined,
}));

const FIRST_TEMPLATE = `/create/review-template/${GOVERNANCE_TEMPLATE_CATALOG[0].slug}`;

let readyState: DocumentReadyState;

beforeEach(() => {
  testRouter.prefetch.mockClear();
  readyState = "interactive";
  vi.spyOn(document, "readyState", "get").mockImplementation(() => readyState);
});

afterEach(() => {
  vi.restoreAllMocks();
  Reflect.deleteProperty(navigator, "connection");
});

function saveData(value: boolean) {
  Object.defineProperty(navigator, "connection", {
    configurable: true,
    value: { saveData: value },
  });
}

const PAGES: [string, () => Promise<ReactElement> | ReactElement][] = [
  [
    "/templates",
    () => (
      <TemplatesPageClient initialGridEntries={GOVERNANCE_TEMPLATE_CATALOG} />
    ),
  ],
  ["/site-map", () => SiteMapPage()],
];

describe.each(PAGES)("%s", (_page, draw) => {
  it("fetches one template page, and only after it has finished loading", async () => {
    render(await draw());
    expect(testRouter.prefetch).not.toHaveBeenCalled();
    fireEvent.load(window);
    expect(testRouter.prefetch.mock.calls).toEqual([[FIRST_TEMPLATE]]);
  });

  it("fetches it at once when opened from another page", async () => {
    readyState = "complete";
    render(await draw());
    expect(testRouter.prefetch.mock.calls).toEqual([[FIRST_TEMPLATE]]);
  });

  it("fetches nothing when the browser asks to save data", async () => {
    saveData(true);
    render(await draw());
    fireEvent.load(window);
    expect(testRouter.prefetch).not.toHaveBeenCalled();
  });
});

it("fetches when the browser says it need not save data", () => {
  saveData(false);
  render(<PrefetchAfterLoad href="/learn" />);
  fireEvent.load(window);
  expect(testRouter.prefetch).toHaveBeenCalledWith("/learn");
});

it("fetches nothing once the visitor has left the page", () => {
  render(<PrefetchAfterLoad href="/learn" />).unmount();
  fireEvent.load(window);
  expect(testRouter.prefetch).not.toHaveBeenCalled();
});

it("leaves page not found waiting for a pointer, finger or the focus", () => {
  readyState = "complete";
  render(<NotFoundSection />);
  expect(testRouter.prefetch).not.toHaveBeenCalled();
});
