import { afterEach, describe, test, expect, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders as render } from "../utils/test-utils";
import UseCaseDetailPage, {
  generateMetadata,
} from "../../app/(marketing)/use-cases/[slug]/page";
import messages from "../../messages/en/index";
import { USE_CASE_DETAIL_SLUGS } from "../../lib/useCaseSyntheticPost";

const push = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({
  notFound: vi.fn(),
  useRouter: () => ({ push }),
}));

vi.mock("../../lib/requestSiteOrigin", () => ({
  getRequestSiteOrigin: async () => "https://communityrule.info",
}));

vi.mock("../../app/components/sections/ContentBanner", () => ({
  default: ({ post, variant, rulePreview }) => (
    <section data-testid="content-banner" data-variant={variant}>
      <h1>{post.frontmatter.title}</h1>
      <p>{post.frontmatter.description}</p>
      <p>{post.frontmatter.author}</p>
      <p>{post.frontmatter.date}</p>
      {rulePreview ? (
        <>
          <p>{rulePreview.title}</p>
          <p>{rulePreview.description}</p>
          {rulePreview.href ? (
            <a href={rulePreview.href}>View community rule</a>
          ) : null}
        </>
      ) : null}
    </section>
  ),
}));

vi.mock("../../app/components/sections/AskOrganizer", () => ({
  default: ({ title, subtitle, buttonText, palette }) => (
    <section data-testid="ask-organizer" data-palette={palette}>
      <h2>{title}</h2>
      <p>{subtitle}</p>
      <button type="button">{buttonText}</button>
    </section>
  ),
}));

describe("UseCaseDetailPage", () => {
  afterEach(() => {
    window.localStorage.clear();
  });

  test("Create rule asks before it replaces a draft", async () => {
    const draft = JSON.stringify({ title: "Oak Court" });
    window.localStorage.setItem("create-flow-anonymous", draft);
    const user = userEvent.setup();
    render(
      await UseCaseDetailPage({
        params: Promise.resolve({ slug: "food-not-bombs" }),
      }),
    );

    await user.click(screen.getByRole("link", { name: "Create rule" }));
    const { createRule, keep } = messages.draftQuestion;
    await screen.findByRole("dialog", { name: createRule.title });
    await user.click(screen.getByRole("button", { name: keep }));

    expect(push).not.toHaveBeenCalled();
    expect(window.localStorage.getItem("create-flow-anonymous")).toBe(draft);
  });

  test.each(USE_CASE_DETAIL_SLUGS)(
    "renders banner, body, footer, and ask organizer for %s",
    async (slug) => {
      const detail = messages.pages.useCasesDetail;
      const contentKey =
        slug === "mutual-aid-colorado"
          ? "mutualAidColorado"
          : slug === "food-not-bombs"
            ? "foodNotBombs"
            : "boulderCountyStreetMedics";
      const entry = detail[contentKey];

      render(
        await UseCaseDetailPage({
          params: Promise.resolve({ slug }),
        }),
      );

      expect(screen.getByTestId("content-banner")).toHaveAttribute(
        "data-variant",
        "useCase",
      );
      expect(
        screen.getByRole("heading", { name: entry.banner.title }),
      ).toBeInTheDocument();
      expect(screen.getByText(entry.ruleCard.description)).toBeInTheDocument();
      expect(
        screen.getByRole("link", { name: "Read the Rule" }),
      ).toHaveAttribute("href", `/use-cases/${slug}/rule`);
      expect(screen.getByRole("link", { name: "Create rule" })).toHaveAttribute(
        "href",
        "/create",
      );
      const metadata = await generateMetadata({
        params: Promise.resolve({ slug }),
      });
      expect(metadata.description).toBe(entry.banner.description);
      expect(
        screen.getByRole("link", { name: /view community rule/i }),
      ).toHaveAttribute("href", `/use-cases/${slug}/rule`);

      const bodySnippet =
        slug === "mutual-aid-colorado"
          ? /The network grew on relationships/
          : slug === "food-not-bombs"
            ? /Boulder Food Not Bombs says it runs without bosses/
            : /one person makes most of its decisions/;
      expect(screen.getByText(bodySnippet)).toBeInTheDocument();

      expect(
        document.querySelector('[data-figma-node="22015:42622"]'),
      ).toBeInTheDocument();
      expect(screen.getByTestId("ask-organizer")).toHaveAttribute(
        "data-palette",
        "inverse",
      );
      expect(
        screen.getByRole("button", { name: "Ask an organizer" }),
      ).toBeInTheDocument();
      expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    },
  );

  test("Mutual Aid Colorado lead, body, and byline match the story frame", async () => {
    render(
      await UseCaseDetailPage({
        params: Promise.resolve({ slug: "mutual-aid-colorado" }),
      }),
    );

    expect(
      screen.getByText(
        "Mutual Aid Colorado wrote down how it makes big decisions while each local group keeps its own say.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /Writing it down means the next organizer can see how the network works without asking the one person who knows/,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText("CommunityRule Creative Team"),
    ).toBeInTheDocument();
    expect(screen.getByText("2027-02-18")).toBeInTheDocument();
    expect(screen.queryByText(/BoCo Street Medics/)).not.toBeInTheDocument();
  });
});
