import type { ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  renderWithProviders as render,
  screen,
  within,
} from "../utils/test-utils";
import { MessagesProvider } from "../../app/contexts/MessagesContext";
import marketingMessages from "../../messages/en/marketing";
import PublicRuleDetailPage from "../../app/(marketing)/rules/[id]/page";
import SharedRuleDetailPage from "../../app/(marketing)/r/[shareSlug]/page";
import {
  emptyRuleAgreement,
  type RuleAgreement,
} from "../../lib/ruleAgreement";
import { getReadablePublishedRule } from "../../lib/server/publishedRules";

vi.mock("next/navigation", () => ({
  notFound: vi.fn(),
  redirect: vi.fn(),
  usePathname: () => "/",
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("../../lib/server/session", () => ({
  getRuleReader: async () => ({ user: null, isInviteSession: false }),
  getSessionUser: async () => null,
}));
vi.mock("../../lib/server/publishedRules", () => ({
  SHARE_LOOKUP_MISS_INTERVAL_MS: 1000,
  getReadablePublishedRule: vi.fn(),
}));

const SAVED_COLOR = "hsl(341, 87%, 93%)";

function readable(
  document: Record<string, unknown>,
  {
    agreement = {},
    ...overrides
  }: { agreement?: Partial<RuleAgreement>; hasMaker?: boolean } = {},
) {
  vi.mocked(getReadablePublishedRule).mockResolvedValue({
    rule: {
      id: "rule-1",
      title: "Juniper Street Food Share",
      summary: null,
      document,
    },
    viewerIsOwner: false,
    viewerIsInvited: false,
    ownerEmail: "maya@example.org",
    hasMaker: true,
    agreement: { ...emptyRuleAgreement(), ...agreement },
    ...overrides,
  } as unknown as Awaited<ReturnType<typeof getReadablePublishedRule>>);
}

/** Their layout sends fewer words than the app's, and a missing one shows as its key. */
const withMarketingWords = (page: ReactElement) => (
  <MessagesProvider messages={marketingMessages}>{page}</MessagesProvider>
);

const pages = {
  "/rules/[id]": async () =>
    withMarketingWords(
      await PublicRuleDetailPage({ params: Promise.resolve({ id: "rule-1" }) }),
    ),
  "/r/[shareSlug]": async () =>
    withMarketingWords(
      await SharedRuleDetailPage({
        params: Promise.resolve({ shareSlug: "abcd-2345" }),
      }),
    ),
};

describe.each(Object.entries(pages))("the community on %s", (_, page) => {
  beforeEach(() => vi.clearAllMocks());

  it("shows its logo", async () => {
    readable({ communityAvatarUrl: "/api/uploads/food-share" });
    const { container } = render(await page());
    expect(container.querySelector("img")).toHaveAttribute(
      "src",
      "/api/uploads/food-share",
    );
  });

  it("shows its mark when it has no logo", async () => {
    readable({});
    render(await page());
    expect(screen.getByText("J")).toBeInTheDocument();
  });
});

describe.each(Object.entries(pages))("the sections on %s", (_, page) => {
  it("each open the section menu from their name", async () => {
    readable({
      sections: ["Values", "Communication"].map((categoryName) => ({
        categoryName,
        entries: [{ title: "Repair", body: "We talk first." }],
      })),
    });
    render(await page());
    for (const name of ["Values", "Communication"]) {
      expect(
        within(screen.getByRole("heading", { level: 2, name })).getByRole(
          "button",
        ),
      ).toHaveAttribute("aria-haspopup", "menu");
    }
  });
});

describe.each(Object.entries(pages))("the Rule's color on %s", (_, page) => {
  beforeEach(() => vi.clearAllMocks());

  const surface = async () => {
    const { container } = render(await page());
    return (
      container.querySelector("article")?.style ?? new CSSStyleDeclaration()
    ).getPropertyValue("--section-surface");
  };

  it("is the one saved with the Rule", async () => {
    readable({ surfaceColor: SAVED_COLOR });
    expect(await surface()).toBe(SAVED_COLOR);
  });

  it("is teal for a Rule with none", async () => {
    readable({});
    expect(await surface()).toContain("teal");
  });
});

describe.each(Object.entries(pages))("the agreement on %s", (_, page) => {
  const HOW = "Lazy consensus. Nobody raised a concern in fifteen days.";
  const agreed = { recorded: true, date: "25 April 2027", how: HOW };

  it("names the day and the way, and nobody who can edit", async () => {
    readable({}, { agreement: agreed });
    const { container } = render(await page());
    expect(screen.getByText("Agreed 25 April 2027")).toBeInTheDocument();
    expect(screen.getByText(HOW)).toBeInTheDocument();
    expect(container).not.toHaveTextContent(/can edit|maya@example\.org/);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("says that the Rule changed since", async () => {
    readable({}, { agreement: { ...agreed, changed: true } });
    render(await page());
    expect(
      screen.getByText("Agreed 25 April 2027. Changed since then."),
    ).toBeInTheDocument();
  });

  it("says that nothing is agreed yet", async () => {
    readable({});
    render(await page());
    expect(screen.getByText("Not yet agreed")).toBeInTheDocument();
  });

  it("says nothing about a Rule nobody owns, unless it has a record", async () => {
    readable({}, { hasMaker: false });
    const { unmount } = render(await page());
    expect(screen.queryByText(/agreed/i)).toBeNull();
    unmount();
    readable({}, { hasMaker: false, agreement: agreed });
    render(await page());
    expect(screen.getByText("Agreed 25 April 2027")).toBeInTheDocument();
  });
});
