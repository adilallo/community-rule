import { beforeEach, describe, expect, it, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import CreateFlowLayoutClient from "../../app/(app)/create/CreateFlowLayoutClient";
import { MissingPageProvider } from "../../app/(app)/create/context/MissingPageContext";
import ReviewTemplatePage from "../../app/(app)/create/review-template/[slug]/page";
import ReviewTemplateLoading from "../../app/(app)/create/review-template/loading";
import { getRuleTemplateBySlug } from "../../lib/server/ruleTemplates";
import messages from "../../messages/en/index";
import { renderWithProviders as render, screen } from "../utils/test-utils";

const address = vi.hoisted(() => ({ pathname: "" }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
  }),
  usePathname: () => address.pathname,
  useSearchParams: () => new URLSearchParams(),
}));

// A server component, which jsdom cannot render.
vi.mock("../../app/components/navigation/ConditionalNavigation", () => ({
  default: () => <header />,
}));

vi.mock("../../lib/create/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../lib/create/api")>()),
  fetchAuthSession: vi.fn(async () => ({ user: null })),
}));

vi.mock("../../lib/server/ruleTemplates", () => ({
  getRuleTemplateBySlug: vi.fn(),
}));

const template = (slug: string, title: string) => ({
  id: "t",
  slug,
  title,
  category: null,
  description: "Members decide together.",
  body: {
    sections: [
      {
        categoryName: "Communication",
        entries: [{ title: "Loomio", body: "Decisions go there." }],
      },
    ],
  },
  sortOrder: 1,
  featured: true,
});

const page = (slug = "consensus") =>
  ReviewTemplatePage({ params: Promise.resolve({ slug }) });

const inFlow = (step: React.ReactNode) =>
  render(<CreateFlowLayoutClient>{step}</CreateFlowLayoutClient>);

const wizard = (step: React.ReactNode) => (
  <MissingPageProvider>
    <CreateFlowLayoutClient>{step}</CreateFlowLayoutClient>
  </MissingPageProvider>
);

describe("a template's page", () => {
  beforeEach(() => {
    vi.mocked(getRuleTemplateBySlug).mockReset();
    address.pathname = "/create/review-template/consensus";
  });

  it("says it is loading once, over shapes nobody can reach", () => {
    const { container } = render(<ReviewTemplateLoading />);

    expect(container).toHaveTextContent(/^Loading template$/);
    expect(screen.getByRole("status")).toHaveTextContent("Loading template");
    expect(container.querySelector("a, button, input, [tabindex]")).toBeNull();
    const shapes = container.querySelectorAll(".motion-late");
    expect(shapes).toHaveLength(2);
    for (const shape of shapes) {
      expect(shape.closest('[aria-hidden="true"]')).not.toBeNull();
      expect(shape).not.toHaveClass("motion-pulse");
      expect(shape.querySelector(".motion-pulse")).not.toBeNull();
    }
  });

  it("opens with the template's name, its own words and who it suits", async () => {
    vi.mocked(getRuleTemplateBySlug).mockResolvedValue(
      template("consensus", "Consensus"),
    );
    render(await page());
    expect(
      screen.getByRole("heading", { level: 1, name: "Consensus" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/^Consensus works when a few people meet often/),
    ).toHaveTextContent(/Good for small groups that meet in person\.$/);
    expect(screen.getByRole("button", { name: "Loomio" })).toBeInTheDocument();
  });

  it("keeps general words for a template the catalog does not list", async () => {
    vi.mocked(getRuleTemplateBySlug).mockResolvedValue(
      template("staging-only", "Staging only"),
    );
    render(await page("staging-only"));
    expect(
      screen.getByText(/^Each template is one way groups decide\./),
    ).toBeInTheDocument();
  });

  it("has a header with only the logo, and both ways on", async () => {
    vi.mocked(getRuleTemplateBySlug).mockResolvedValue(
      template("consensus", "Consensus"),
    );
    inFlow(await page());
    expect(
      await screen.findByRole("button", { name: "Customize" }),
    ).toBeEnabled();
    expect(
      screen.getByRole("button", { name: "Use without changes" }),
    ).toBeEnabled();
    expect(screen.queryByRole("button", { name: "Exit" })).toBeNull();
  });

  it("offers only Back while the template loads", async () => {
    inFlow(<ReviewTemplateLoading />);
    expect(
      await screen.findByRole("button", { name: "Customize" }),
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Use without changes" }),
    ).toBeDisabled();
    expect(screen.getByRole("button", { name: "Back" })).toBeEnabled();
  });

  it("is Page not found without the wizard's bars when no template has the address, until the next address", async () => {
    address.pathname = "/create/review-template/nope";
    vi.mocked(getRuleTemplateBySlug).mockResolvedValue(null);
    const { rerender } = render(wizard(await page("nope")));

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: messages.pages.notFoundPage.heading,
      }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("main")).toHaveLength(1);
    expect(screen.getAllByRole("banner")).toHaveLength(1);
    expect(screen.queryByRole("button", { name: "Customize" })).toBeNull();
    expect(screen.queryByRole("status")).toBeNull();

    address.pathname = "/create/review-template/consensus";
    vi.mocked(getRuleTemplateBySlug).mockResolvedValue(
      template("consensus", "Consensus"),
    );
    rerender(wizard(await page()));
    expect(
      screen.getByRole("heading", { level: 1, name: "Consensus" }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("button", { name: "Customize" }),
    ).toBeEnabled();
  });

  it("does not say Page not found when the lookup failed", async () => {
    vi.mocked(getRuleTemplateBySlug).mockRejectedValue(new Error("down"));
    await expect(page()).rejects.toThrow("down");
  });
});
