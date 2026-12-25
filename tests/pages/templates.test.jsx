import {
  renderWithProviders as render,
  screen,
  cleanup,
} from "../utils/test-utils";
import userEvent from "@testing-library/user-event";
import { describe, test, expect, afterEach, beforeEach, vi } from "vitest";
import { useSearchParams } from "next/navigation";
import TemplatesPageClient from "../../app/(marketing)/templates/TemplatesPageClient";
import { testRouter } from "../mocks/navigation";
import { GOVERNANCE_TEMPLATE_CATALOG } from "../../lib/templates/governanceTemplateCatalog";
import { CREATE_FLOW_ANONYMOUS_KEY } from "../../app/(app)/create/utils/anonymousDraftStorage";
import { CORE_VALUE_DETAILS_STORAGE_KEY } from "../../app/(app)/create/utils/coreValueDetailsLocalStorage";
import {
  readStoredTemplateReviewBackTarget,
  rememberTemplateReviewBackFromPath,
} from "../../lib/create/templateReviewBackTarget";

const draft = JSON.stringify({ title: "Oak Park Commons" });
const valueDetails = JSON.stringify({
  1: { meaning: "Trust", signals: "Share the minutes" },
});

beforeEach(() => {
  testRouter.push.mockClear();
  vi.mocked(useSearchParams).mockReturnValue(new URLSearchParams());
  window.localStorage.clear();
});

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

describe("Templates page (/templates)", () => {
  test("renders title, intro, and full catalog", () => {
    render(
      <TemplatesPageClient initialGridEntries={GOVERNANCE_TEMPLATE_CATALOG} />,
    );

    expect(
      screen.getByRole("heading", { name: "Templates", level: 1 }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /Thirteen patterns groups use to decide. Use one as it is or change it until it fits your community/,
      ),
    ).toBeInTheDocument();

    for (const entry of GOVERNANCE_TEMPLATE_CATALOG) {
      expect(screen.getByText(entry.title)).toBeInTheDocument();
    }
    expect(screen.queryByText("RECOMMENDED")).not.toBeInTheDocument();
  });

  test("card titles come one level under the page title", () => {
    render(
      <TemplatesPageClient initialGridEntries={GOVERNANCE_TEMPLATE_CATALOG} />,
    );

    expect(
      screen
        .getAllByRole("heading", { level: 2 })
        .map((heading) => heading.textContent),
    ).toEqual(GOVERNANCE_TEMPLATE_CATALOG.map((entry) => entry.title));
    expect(screen.queryByRole("heading", { level: 3 })).not.toBeInTheDocument();
  });

  test("each template card is a link to review flow for its slug", () => {
    render(
      <TemplatesPageClient initialGridEntries={GOVERNANCE_TEMPLATE_CATALOG} />,
    );

    for (const entry of GOVERNANCE_TEMPLATE_CATALOG) {
      expect(
        screen.getByRole("link", {
          name: entry.title,
        }),
      ).toHaveAttribute("href", `/create/review-template/${entry.slug}`);
    }
  });

  test("opening a template from /templates remembers catalog Back, even after a Home referrer", async () => {
    rememberTemplateReviewBackFromPath("/");
    const user = userEvent.setup();
    render(
      <TemplatesPageClient initialGridEntries={GOVERNANCE_TEMPLATE_CATALOG} />,
    );

    await user.click(screen.getByRole("link", { name: /Consensus/i }));

    expect(readStoredTemplateReviewBackTarget()).toBe("/templates");
  });

  test.each([
    ["direct", ""],
    ["in-flow", "?fromFlow=1"],
  ])(
    "%s entry preserves the draft and value details on preview",
    async (_, query) => {
      vi.mocked(useSearchParams).mockReturnValue(new URLSearchParams(query));
      window.localStorage.setItem(CREATE_FLOW_ANONYMOUS_KEY, draft);
      window.localStorage.setItem(CORE_VALUE_DETAILS_STORAGE_KEY, valueDetails);
      const user = userEvent.setup();
      render(
        <TemplatesPageClient
          initialGridEntries={GOVERNANCE_TEMPLATE_CATALOG}
        />,
      );

      const link = screen.getByRole("link", { name: /Consensus/i });
      expect(link).toHaveAttribute(
        "href",
        `/create/review-template/consensus${query}`,
      );
      await user.click(link);

      expect(window.localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY)).toBe(
        draft,
      );
      expect(window.localStorage.getItem(CORE_VALUE_DETAILS_STORAGE_KEY)).toBe(
        valueDetails,
      );
    },
  );
});
