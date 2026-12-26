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
  default: ({ title, subtitle, buttonText, palette, buttonClassName }) => (
    <section data-testid="ask-organizer" data-palette={palette}>
      <h2>{title}</h2>
      <p>{subtitle}</p>
      <button type="button" className={buttonClassName}>
        {buttonText}
      </button>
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
      const description =
        messages.metadata.useCasesDetail[contentKey].description ??
        entry.banner.description;
      expect(metadata.description).toBe(description);
      expect(metadata.openGraph.description).toBe(description);
      expect(metadata.twitter.description).toBe(description);
      expect(
        screen.getByRole("link", { name: /view community rule/i }),
      ).toHaveAttribute("href", `/use-cases/${slug}/rule`);

      const bodySnippet =
        slug === "mutual-aid-colorado"
          ? /It keeps a directory, a calendar and the Atelier/
          : slug === "food-not-bombs"
            ? /Boulder Food Not Bombs says it runs without bosses/
            : /They share more of the decisions as people do the work/;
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

  test.each([
    ["mutual-aid-colorado", true],
    ["food-not-bombs", false],
    ["boulder-county-street-medics", false],
  ])("%s has white text and white buttons: %s", async (slug, white) => {
    const { container } = render(
      await UseCaseDetailPage({ params: Promise.resolve({ slug }) }),
    );
    const page = container.querySelector(".section-tint");
    expect(page.classList.contains("section-white-text")).toBe(white);
    expect(
      page.style.getPropertyValue("--section-surface") ===
        "var(--color-surface-default-brand-mutual-aid)",
    ).toBe(white);
    for (const button of [
      screen.getByRole("link", { name: "Read the Rule" }),
      screen.getByRole("button", { name: "Ask an organizer" }),
    ]) {
      expect(button.classList.contains("button-white")).toBe(white);
    }
    expect(screen.getByRole("link", { name: "Create rule" })).not.toHaveClass(
      "button-white",
    );
  });

  test("two stories have preview words of their own and Food Not Bombs keeps its banner line", async () => {
    const preview = async (slug) => {
      const { container } = render(
        await UseCaseDetailPage({ params: Promise.resolve({ slug }) }),
      );
      const { description: structured } = JSON.parse(
        container.querySelector('script[type="application/ld+json"]')
          .textContent,
      );
      const { title, description } = await generateMetadata({
        params: Promise.resolve({ slug }),
      });
      expect(structured).toBe(description);
      return { title, description };
    };
    const { foodNotBombs } = messages.pages.useCasesDetail;

    expect(await preview("boulder-county-street-medics")).toEqual({
      title: "How Boulder County Street Medics started over",
      description:
        "Boulder County Street Medics teach first aid free to anyone. Read their story and the Rule they work by.",
    });
    expect(await preview("mutual-aid-colorado")).toEqual({
      title: "How Mutual Aid Colorado decides",
      description:
        "How Mutual Aid Colorado makes decisions, works with member groups and handles disagreement.",
    });
    expect((await preview("food-not-bombs")).description).toBe(
      foodNotBombs.banner.description,
    );
  });

  test("Mutual Aid Colorado lead, body, and byline match the story frame", async () => {
    render(
      await UseCaseDetailPage({
        params: Promise.resolve({ slug: "mutual-aid-colorado" }),
      }),
    );

    expect(
      screen.getByText(
        "A small core makes the big decisions and every group runs itself.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /If someone was harmed they skip that step/,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText("CommunityRule Creative Team"),
    ).toBeInTheDocument();
    expect(screen.getByText("2027-02-18")).toBeInTheDocument();
    expect(screen.queryByText(/BoCo Street Medics/)).not.toBeInTheDocument();
  });
});
