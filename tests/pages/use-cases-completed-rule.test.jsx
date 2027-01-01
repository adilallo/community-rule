import { describe, test, expect, vi } from "vitest";
import {
  act,
  screen,
  waitFor,
  within,
  render as rtlRender,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders as render } from "../utils/test-utils";
import { MessagesProvider } from "../../app/contexts/MessagesContext";
import UseCaseCompletedRulePage from "../../app/(marketing-case-study)/use-cases/[slug]/rule/page";
import MarketingCaseStudyLayout from "../../app/(marketing-case-study)/layout";
import UseCaseRuleLayout from "../../app/(marketing-case-study)/use-cases/[slug]/rule/layout";
import messages from "../../messages/en/index";
import marketingMessages from "../../messages/en/marketing";
import { getTranslation } from "../../lib/i18n/getTranslation";
import {
  USE_CASE_DETAIL_SLUGS,
  useCaseContentKeyForSlug,
} from "../../lib/useCaseSyntheticPost";
import { readLastPublishedRule } from "../../lib/create/lastPublishedRule";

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

vi.mock("../../lib/create/loginRequests", async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, fetchAuthSession: () => mockFetchAuthSession() };
});

vi.mock("../../lib/create/copyRequests", () => ({
  duplicateUseCaseTemplate: (...args) => mockDuplicateUseCaseTemplate(...args),
}));

vi.mock("../../app/(app)/create/hooks/useCreateFlowMdUp", () => ({
  useCreateFlowMdUp: () => true,
}));

async function openCopyDialog(user, slug = "food-not-bombs") {
  mockDuplicateUseCaseTemplate.mockReset();
  mockPush.mockClear();
  mockOpenLogin.mockClear();
  mockFetchAuthSession.mockResolvedValue({
    user: { id: "u1", email: "a@b.c" },
  });
  const { unmount } = rtlRender(
    <MessagesProvider messages={marketingMessages}>
      {await UseCaseCompletedRulePage({ params: Promise.resolve({ slug }) })}
    </MessagesProvider>,
  );
  await user.click(
    screen.getByRole("button", {
      name: messages.pages.useCasesCompletedRule.topNav.duplicateAriaLabel,
    }),
  );
  const dialog = within(await screen.findByRole("dialog"));
  return {
    dialog,
    name: dialog.getByLabelText("What is your community called?"),
    confirm: dialog.getByRole("button", { name: "Make a copy" }),
    unmount,
  };
}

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
      expect(screen.getByText(fixture.title[0])).toBeInTheDocument();
      if (slug === "mutual-aid-colorado") {
        expect(
          screen.getByText(/The people who make the big decisions. Any one of them can stop one/),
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
    "%s reads from values to conflict management, and its menu goes to each",
    async (slug) => {
      const names = [
        "Values",
        "Communication",
        "Membership",
        "Decision-making",
        "Conflict management",
      ];
      Element.prototype.scrollIntoView = vi.fn();
      render(
        await UseCaseCompletedRulePage({ params: Promise.resolve({ slug }) }),
      );
      expect(
        screen
          .getAllByRole("heading", { level: 2 })
          .map((heading) => heading.textContent),
      ).toEqual(names);

      const user = userEvent.setup();
      for (const name of names) {
        await user.click(screen.getByRole("button", { name: "Values" }));
        const rows = screen.getAllByRole("menuitemradio");
        expect(rows.map((row) => row.textContent)).toEqual(names);
        await user.click(rows[names.indexOf(name)]);
        expect(
          screen.getByRole("heading", { level: 2, name }),
        ).toHaveFocus();
      }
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

  test("the layouts start with a skip link to the Rule", () => {
    render(
      <MarketingCaseStudyLayout>
        <UseCaseRuleLayout>
          <p>Rule</p>
        </UseCaseRuleLayout>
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
    expect(
      screen.getByText("Link copied").closest("[role=status], [role=alert]"),
    ).toHaveTextContent(/^Link copied$/);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  test.each([
    ["mutual-aid-colorado", true],
    ["food-not-bombs", false],
    ["boulder-county-street-medics", false],
  ])(
    "%s has white text: %s, and never in the Link copied message",
    async (slug, white) => {
      const user = userEvent.setup();
      Object.defineProperty(window.navigator, "clipboard", {
        configurable: true,
        value: { writeText: vi.fn().mockResolvedValue(undefined) },
      });
      render(
        await UseCaseCompletedRulePage({ params: Promise.resolve({ slug }) }),
      );
      const isWhite = (element) =>
        element.closest(".section-white-text") !== null;

      expect(isWhite(screen.getByRole("heading", { level: 1 }))).toBe(white);
      expect(isWhite(screen.getByRole("region", { name: /Rule$/ }))).toBe(
        white,
      );
      expect(isWhite(screen.getByRole("button", { name: "Share" }))).toBe(
        white,
      );
      await user.click(screen.getByRole("button", { name: "Share" }));
      expect(isWhite(screen.getByText("Link copied"))).toBe(false);
    },
  );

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

  test("A session that cannot be read says so and does not ask to log in", async () => {
    const user = userEvent.setup();
    mockOpenLogin.mockClear();
    mockFetchAuthSession.mockResolvedValue({ user: null, failed: true });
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
    expect(
      await screen.findByText("Something went wrong. Try again."),
    ).toBeInTheDocument();
    expect(mockOpenLogin).not.toHaveBeenCalled();
  });

  test.each(USE_CASE_DETAIL_SLUGS)(
    "Make a copy of %s asks for a name, then opens Copy ready",
    async (slug) => {
      const user = userEvent.setup();
      const { dialog, name, confirm } = await openCopyDialog(user, slug);
      const fixture =
        messages.pages.useCasesCompletedRules[useCaseContentKeyForSlug(slug)];
      expect(
        dialog.getByText(`Stays with ${fixture.title}`),
      ).toBeInTheDocument();
      expect(dialog.getByText(/It is in your account, a@b\.c\./)).toBeInTheDocument();
      expect(dialog.getByText("Add a logo")).toBeInTheDocument();
      expect(
        dialog.getByText("Optional. A simple logo or graphic works best."),
      ).toBeInTheDocument();

      await user.click(confirm);
      expect(mockDuplicateUseCaseTemplate).not.toHaveBeenCalled();

      mockDuplicateUseCaseTemplate.mockResolvedValue({
        ok: true,
        id: "rule-copy",
        title: "Cedar Tenants",
        summary: null,
        document: fixture.document,
        copiedFromTitle: fixture.title,
        copiedNameHit: null,
      });
      await user.type(name, "Cedar Tenants");
      await user.dblClick(confirm);
      expect(mockDuplicateUseCaseTemplate).toHaveBeenCalledTimes(1);
      expect(mockDuplicateUseCaseTemplate).toHaveBeenCalledWith(
        slug,
        "Cedar Tenants",
        null,
      );
      expect(mockPush).toHaveBeenCalledWith("/create/completed?copied=1");
      expect(readLastPublishedRule()).toMatchObject({
        id: "rule-copy",
        title: "Cedar Tenants",
        summary: null,
        copiedFromTitle: fixture.title,
      });
    },
  );

  test("Cancel makes no copy", async () => {
    const user = userEvent.setup();
    const { dialog, name } = await openCopyDialog(user);
    await user.type(name, "Cedar Tenants");
    await user.click(dialog.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(mockDuplicateUseCaseTemplate).not.toHaveBeenCalled();
    expect(mockPush).not.toHaveBeenCalled();
  });

  test("A failed copy says so in the site's words and can be tried again", async () => {
    const user = userEvent.setup();
    const { dialog, name, confirm } = await openCopyDialog(user);
    mockDuplicateUseCaseTemplate.mockResolvedValue({
      ok: false,
      error: "P2024 pool timeout",
      status: 500,
    });
    await user.type(name, "Cedar Tenants");
    await user.click(confirm);
    expect(
      await dialog.findByText("Could not make a copy. Try again."),
    ).toBeInTheDocument();
    expect(screen.queryByText(/P2024/)).not.toBeInTheDocument();
    await user.click(confirm);
    expect(mockDuplicateUseCaseTemplate).toHaveBeenCalledTimes(2);
  });

  test("A session that ended in between asks to log in", async () => {
    const user = userEvent.setup();
    const { name, confirm } = await openCopyDialog(user);
    mockOpenLogin.mockClear();
    mockDuplicateUseCaseTemplate.mockResolvedValue({ ok: false, status: 401 });
    await user.type(name, "Cedar Tenants");
    await user.click(confirm);
    expect(mockOpenLogin).toHaveBeenCalledWith(
      expect.objectContaining({ nextPath: "/use-cases/food-not-bombs/rule" }),
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  test.each([
    ["the login has ended", { ok: false, status: 401 }],
    [
      "the copy is made",
      {
        ok: true,
        id: "rule-copy",
        title: "Cedar Tenants",
        summary: null,
        document: {},
        copiedFromTitle: "Food Not Bombs Boulder",
        copiedNameHit: null,
      },
    ],
  ])(
    "Escape keeps a working copy open, and after leaving nothing opens when %s",
    async (_name, answer) => {
      sessionStorage.clear();
      const user = userEvent.setup();
      const { name, confirm, unmount } = await openCopyDialog(user);
      let respond;
      mockDuplicateUseCaseTemplate.mockReturnValue(
        new Promise((resolve) => {
          respond = resolve;
        }),
      );
      await user.type(name, "Cedar Tenants");
      await user.click(confirm);
      await waitFor(() => expect(confirm).toHaveAccessibleName("Copying"));
      await user.keyboard("{Escape}");
      expect(confirm).toBeInTheDocument();

      unmount();
      await act(async () => respond(answer));
      expect(mockOpenLogin).not.toHaveBeenCalled();
      expect(mockPush).not.toHaveBeenCalled();
      expect(readLastPublishedRule()).toBeNull();
    },
  );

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
