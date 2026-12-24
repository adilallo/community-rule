import { describe, test, expect, vi } from "vitest";
import { screen, render as rtlRender } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders as render } from "../utils/test-utils";
import { MessagesProvider } from "../../app/contexts/MessagesContext";
import UseCaseCompletedRulePage from "../../app/(marketing-case-study)/use-cases/[slug]/rule/page";
import MarketingCaseStudyLayout from "../../app/(marketing-case-study)/layout";
import messages from "../../messages/en/index";
import marketingMessages from "../../messages/en/marketing";
import { getTranslation } from "../../lib/i18n/getTranslation";
import { USE_CASE_DETAIL_SLUGS } from "../../lib/useCaseSyntheticPost";

const mockPush = vi.fn();
const mockOpenLogin = vi.fn();
const mockFetchAuthSession = vi.fn();
const mockDuplicateUseCaseTemplate = vi.fn();

vi.mock("next/navigation", () => ({
  notFound: vi.fn(),
  useRouter: () => ({ push: mockPush }),
  usePathname: () => "/use-cases/food-not-bombs/rule",
}));

vi.mock("../../app/contexts/AuthModalContext", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    useAuthModal: () => ({
      openLogin: mockOpenLogin,
      closeLogin: vi.fn(),
    }),
  };
});

vi.mock("../../lib/create/api", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    fetchAuthSession: () => mockFetchAuthSession(),
    duplicateUseCaseTemplate: (slug) => mockDuplicateUseCaseTemplate(slug),
  };
});

vi.mock("../../app/(app)/create/hooks/useCreateFlowMdUp", () => ({
  useCreateFlowMdUp: () => true,
}));

describe("UseCaseCompletedRulePage", () => {
  test.each(USE_CASE_DETAIL_SLUGS)(
    "renders completed rule for %s",
    async (slug) => {
      const contentKey =
        slug === "mutual-aid-colorado"
          ? "mutualAidColorado"
          : slug === "food-not-bombs"
            ? "foodNotBombs"
            : "boulderCountyStreetMedics";
      const fixture = messages.pages.useCasesCompletedRules[contentKey];

      render(
        await UseCaseCompletedRulePage({
          params: Promise.resolve({ slug }),
        }),
      );

      expect(
        screen.getByRole("heading", { name: fixture.title }),
      ).toBeInTheDocument();
      if (slug === "mutual-aid-colorado") {
        expect(
          screen.getByText(/as equals, never as their boss or their charity/),
        ).toBeInTheDocument();
        expect(
          screen.queryByText(/Food Not Bombs is not a charity/),
        ).not.toBeInTheDocument();
      }
      if (slug === "food-not-bombs") {
        expect(
          screen.getByText(/Food Not Bombs is not a charity/),
        ).toBeInTheDocument();
      }
      if (slug === "boulder-county-street-medics") {
        expect(screen.getByText("Membership")).toBeInTheDocument();
        expect(screen.getByText("Roles and teaching")).toBeInTheDocument();
      }
      expect(screen.getByText("Values")).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: /back to the story/i }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", {
          name: messages.pages.useCasesCompletedRule.topNav.duplicateAriaLabel,
        }),
      ).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Share" })).toBeInTheDocument();
    },
  );

  test.each(["mutual-aid-colorado", "food-not-bombs"])(
    "%s reads from values to conflict management",
    async (slug) => {
      render(
        await UseCaseCompletedRulePage({ params: Promise.resolve({ slug }) }),
      );
      expect(
        screen
          .getAllByRole("heading", { level: 2 })
          .map((heading) => heading.textContent),
      ).toEqual([
        "Values",
        "Communication",
        "Membership",
        "Decision-making",
        "Conflict management",
      ]);
    },
  );

  test("the header is named for the Rule, not the create flow", async () => {
    render(
      await UseCaseCompletedRulePage({
        params: Promise.resolve({ slug: "food-not-bombs" }),
      }),
    );
    expect(
      screen.getByRole("banner", { name: "Boulder Food Not Bombs’ Rule" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("navigation", { name: "Rule actions" }),
    ).toBeInTheDocument();
  });

  test("the layout starts with a skip link to the Rule", () => {
    render(
      <MarketingCaseStudyLayout>
        <p>Rule</p>
      </MarketingCaseStudyLayout>,
    );
    const link = screen.getByRole("link", { name: "Skip to content" });
    expect(link).toHaveAttribute("href", `#${screen.getByRole("main").id}`);
    expect(
      link.compareDocumentPosition(screen.getByRole("main")) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  test("the heading stays outside the scrolling Rule column", async () => {
    const fixture = messages.pages.useCasesCompletedRules.foodNotBombs;
    render(
      await UseCaseCompletedRulePage({
        params: Promise.resolve({ slug: "food-not-bombs" }),
      }),
    );

    const heading = screen.getByRole("heading", { name: fixture.title });
    const ruleColumn = screen.getByRole("region", { name: /Rule$/ });
    expect(ruleColumn).toHaveClass("tall:lg:overflow-y-auto");
    expect(ruleColumn).not.toContainElement(heading);
  });

  test("marketing message bundle resolves Share (not the dotted create.topNav key)", () => {
    expect(getTranslation(marketingMessages, "create.topNav.share")).toBe(
      "Share",
    );
  });

  test("Share copies the page link through a banner instead of a privacy modal", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(window.navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });

    render(
      await UseCaseCompletedRulePage({
        params: Promise.resolve({ slug: "food-not-bombs" }),
      }),
    );

    await user.click(screen.getByRole("button", { name: "Share" }));
    expect(writeText).toHaveBeenCalled();
    expect(screen.getByText("Link copied")).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  test("Share button reads Share under the marketing case-study bundle", async () => {
    rtlRender(
      <MessagesProvider messages={marketingMessages}>
        {await UseCaseCompletedRulePage({
          params: Promise.resolve({ slug: "mutual-aid-colorado" }),
        })}
      </MessagesProvider>,
    );

    expect(screen.getByRole("button", { name: "Share" })).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "create.topNav.share" }),
    ).not.toBeInTheDocument();
  });

  test("Duplicate opens login when signed out", async () => {
    const user = userEvent.setup();
    mockOpenLogin.mockClear();
    mockFetchAuthSession.mockResolvedValue({ user: null });

    render(
      await UseCaseCompletedRulePage({
        params: Promise.resolve({ slug: "food-not-bombs" }),
      }),
    );

    await user.click(
      screen.getByRole("button", {
        name: messages.pages.useCasesCompletedRule.topNav.duplicateAriaLabel,
      }),
    );
    expect(mockOpenLogin).toHaveBeenCalledWith(
      expect.objectContaining({
        nextPath: "/use-cases/food-not-bombs/rule",
      }),
    );
    expect(mockDuplicateUseCaseTemplate).not.toHaveBeenCalled();
  });

  test("Duplicate saves to profile when signed in", async () => {
    const user = userEvent.setup();
    mockPush.mockClear();
    mockFetchAuthSession.mockResolvedValue({
      user: { id: "u1", email: "a@b.c" },
    });
    mockDuplicateUseCaseTemplate.mockResolvedValue({
      ok: true,
      id: "rule-copy",
      title: "Boulder Food Not Bombs Template (Copy)",
    });

    render(
      await UseCaseCompletedRulePage({
        params: Promise.resolve({ slug: "food-not-bombs" }),
      }),
    );

    await user.click(
      screen.getByRole("button", {
        name: messages.pages.useCasesCompletedRule.topNav.duplicateAriaLabel,
      }),
    );
    expect(mockDuplicateUseCaseTemplate).toHaveBeenCalledWith("food-not-bombs");
    expect(mockPush).toHaveBeenCalledWith("/profile");
  });

  test("A double tap on Make a copy asks for one copy", async () => {
    const user = userEvent.setup();
    mockDuplicateUseCaseTemplate.mockClear();
    mockFetchAuthSession.mockResolvedValue({
      user: { id: "u1", email: "a@b.c" },
    });
    mockDuplicateUseCaseTemplate.mockResolvedValue({ ok: true, id: "copy" });
    render(
      await UseCaseCompletedRulePage({
        params: Promise.resolve({ slug: "food-not-bombs" }),
      }),
    );

    await user.dblClick(
      screen.getByRole("button", {
        name: messages.pages.useCasesCompletedRule.topNav.duplicateAriaLabel,
      }),
    );
    expect(mockDuplicateUseCaseTemplate).toHaveBeenCalledTimes(1);
  });

  test("A failed copy says so in the site's words and can be tried again", async () => {
    const user = userEvent.setup();
    mockDuplicateUseCaseTemplate.mockClear();
    mockFetchAuthSession.mockResolvedValue({
      user: { id: "u1", email: "a@b.c" },
    });
    mockDuplicateUseCaseTemplate.mockResolvedValue({
      ok: false,
      error: "P2024 pool timeout",
      status: 500,
    });
    render(
      await UseCaseCompletedRulePage({
        params: Promise.resolve({ slug: "food-not-bombs" }),
      }),
    );
    const copy = screen.getByRole("button", {
      name: messages.pages.useCasesCompletedRule.topNav.duplicateAriaLabel,
    });

    await user.click(copy);
    expect(
      await screen.findByText("Something went wrong. Try again."),
    ).toBeInTheDocument();
    expect(screen.queryByText(/P2024/)).not.toBeInTheDocument();

    await user.click(copy);
    expect(mockDuplicateUseCaseTemplate).toHaveBeenCalledTimes(2);
  });

  test("Return navigates to use case detail", async () => {
    const user = userEvent.setup();
    mockPush.mockClear();

    render(
      await UseCaseCompletedRulePage({
        params: Promise.resolve({ slug: "mutual-aid-colorado" }),
      }),
    );

    await user.click(
      screen.getByRole("button", { name: /back to the story/i }),
    );
    expect(mockPush).toHaveBeenCalledWith("/use-cases/mutual-aid-colorado");
  });
});
