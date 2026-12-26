import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  renderWithProviders as render,
  screen,
  within,
} from "../utils/test-utils";
import PublicRuleDetailPage from "../../app/(marketing)/rules/[id]/page";
import SharedRuleDetailPage from "../../app/(marketing)/r/[shareSlug]/page";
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

function readable(document: Record<string, unknown>) {
  vi.mocked(getReadablePublishedRule).mockResolvedValue({
    rule: {
      id: "rule-1",
      title: "Juniper Street Food Share",
      summary: null,
      document,
    },
    viewerIsOwner: false,
    viewerIsInvited: false,
  } as unknown as Awaited<ReturnType<typeof getReadablePublishedRule>>);
}

const pages = {
  "/rules/[id]": () =>
    PublicRuleDetailPage({ params: Promise.resolve({ id: "rule-1" }) }),
  "/r/[shareSlug]": () =>
    SharedRuleDetailPage({
      params: Promise.resolve({ shareSlug: "abcd-2345" }),
    }),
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
