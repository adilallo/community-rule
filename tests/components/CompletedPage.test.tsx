import { useSearchParams } from "next/navigation";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent } from "@testing-library/react";
import {
  renderWithProviders as render,
  screen,
  waitFor,
  within,
} from "../utils/test-utils";
import "@testing-library/jest-dom/vitest";
import { CompletedScreen } from "../../app/(app)/create/screens/completed/CompletedScreen";
import { CompletedNoticeContext } from "../../app/(app)/create/context/CompletedNoticeContext";
import {
  CreateFlowToast,
  CreateFlowToastProvider,
} from "../../app/(app)/create/context/CreateFlowToastContext";
import {
  CREATE_FLOW_LAST_PUBLISHED_KEY,
  readLastPublishedRule,
  writeLastPublishedRule,
} from "../../lib/create/lastPublishedRule";
import {
  CREATE_FLOW_COMPLETED_CELEBRATE_QUERY,
  CREATE_FLOW_COMPLETED_CELEBRATE_VALUE,
} from "../../app/(app)/create/utils/flowSteps";
import { CREATE_ROUTES } from "../../app/(app)/create/utils/createFlowPaths";
import completed from "../../messages/en/create/reviewAndComplete/completed.json";
import { CREATE_FLOW_ANONYMOUS_KEY } from "../../app/(app)/create/utils/anonymousDraftStorage";
import {
  DRAFT_KEY,
  ownCopy,
  pinDraftCopy,
  rememberLastAccount,
  resetDraftAccount,
} from "../../lib/create/draftAccount";
import { formatInviteLastChanged } from "../../lib/create/inviteLastChanged";
import { ruleSurfaceColor } from "../../lib/create/previewSurfaceColor";
import useCasesCompletedRules from "../../messages/en/pages/useCasesCompletedRules.json";
import { testRouter } from "../mocks/navigation";

const LOGO_URL = "/api/uploads/11111111-1111-4111-8111-111111111111";

const fetchPublishedRuleDetail = vi.hoisted(() => vi.fn());
const patchRuleAgreement = vi.hoisted(() => vi.fn());
const loadServerDraft = vi.hoisted(() => vi.fn());
const fetchRuleInThisBrowser = vi.hoisted(() => vi.fn());

vi.mock("../../lib/create/api", () => ({
  fetchPublishedRuleDetail: (...args: unknown[]) =>
    fetchPublishedRuleDetail(...args),
  patchRuleAgreement: (...args: unknown[]) => patchRuleAgreement(...args),
  fetchGuestRuleShare: async () => ({ ok: false, status: 0, error: "" }),
  loadServerDraft: () => loadServerDraft(),
  fetchRuleInThisBrowser: () => fetchRuleInThisBrowser(),
  fetchAuthSession: async () => ({
    user: { id: "u1", email: "maker@example.org" },
  }),
}));

const storedRuleFixture = {
  id: "rule-fixture-1",
  title: "Fixture Community Rule",
  summary: "A short summary for tests.",
  document: {
    sections: [
      {
        categoryName: "Values",
        entries: [
          {
            title: "Fixture value title",
            body: "Fixture value body text for the test document.",
          },
        ],
      },
      {
        categoryName: "Communication",
        entries: [
          {
            title: "Fixture channel",
            body: "How we talk to each other.",
          },
        ],
      },
    ],
  },
};

function storeRule(extra: Record<string, unknown> = {}) {
  sessionStorage.setItem(
    CREATE_FLOW_LAST_PUBLISHED_KEY,
    JSON.stringify({ ...storedRuleFixture, ...extra }),
  );
}

function mockSearchParams(record?: Record<string, string>) {
  vi.mocked(useSearchParams).mockReturnValue(
    new URLSearchParams(record ?? undefined) as NonNullable<
      ReturnType<typeof useSearchParams>
    >,
  );
}

describe("CompletedScreen", () => {
  beforeEach(() => {
    sessionStorage.removeItem(CREATE_FLOW_LAST_PUBLISHED_KEY);
    fetchPublishedRuleDetail.mockReset();
    patchRuleAgreement.mockReset();
    loadServerDraft.mockReset().mockResolvedValue({ ok: true, draft: null });
    fetchRuleInThisBrowser
      .mockReset()
      .mockResolvedValue({ ok: true, ruleId: null });
    testRouter.replace.mockReset();
    testRouter.push.mockReset();
    localStorage.clear();
    mockSearchParams();
  });

  afterEach(() => {
    sessionStorage.removeItem(CREATE_FLOW_LAST_PUBLISHED_KEY);
  });

  it("says there is no finished Rule and offers to start one", async () => {
    render(<CompletedScreen />);
    const headings = await screen.findAllByRole("heading", { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveTextContent("No finished Rule here yet");
    fireEvent.click(screen.getByRole("link", { name: "Create rule" }));
    await waitFor(() => {
      expect(testRouter.push).toHaveBeenCalledWith(
        CREATE_ROUTES.createFirstStep,
      );
    });
    expect(testRouter.replace).not.toHaveBeenCalled();
  });

  it("names the tab after the Rule, and lets go of it on leaving", async () => {
    storeRule();
    const { unmount } = render(<CompletedScreen />);
    expect(document.title).toBe(
      "Fixture Community Rule’s Rule — CommunityRule",
    );
    expect(document.querySelectorAll("title")).toHaveLength(1);
    unmount();
    expect(document.querySelectorAll("title")).toHaveLength(0);
  });

  it("says in the tab that there is no finished Rule", async () => {
    render(<CompletedScreen />);
    await waitFor(() =>
      expect(document.title).toBe("No finished Rule here yet — CommunityRule"),
    );
  });

  it("opens the first step, which shows a draft in the account", async () => {
    vi.stubEnv("NEXT_PUBLIC_ENABLE_BACKEND_SYNC", "true");
    loadServerDraft.mockResolvedValue({
      ok: true,
      draft: { title: "Juniper Street Food Share" },
    });
    render(<CompletedScreen />);
    fireEvent.click(await screen.findByRole("link", { name: "Create rule" }));
    expect(testRouter.push).toHaveBeenCalledWith(CREATE_ROUTES.createFirstStep);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    vi.unstubAllEnvs();
  });

  it("goes back to a draft in progress when there is no finished Rule", async () => {
    localStorage.setItem(
      CREATE_FLOW_ANONYMOUS_KEY,
      JSON.stringify({ title: "Juniper Street Food Share" }),
    );
    render(<CompletedScreen />);
    await waitFor(() => {
      expect(testRouter.replace).toHaveBeenCalledWith(
        CREATE_ROUTES.createFirstStep,
      );
    });
  });

  it("goes back to an account's draft once the session has answered", async () => {
    const maker = { id: "u1", email: "maker@example.org" };
    resetDraftAccount();
    window.history.replaceState(null, "", CREATE_ROUTES.completed);
    rememberLastAccount(maker);
    localStorage.setItem(
      DRAFT_KEY + ownCopy(maker.id),
      JSON.stringify({ title: "Juniper Street Food Share" }),
    );
    render(<CompletedScreen />);
    await screen.findByText("No finished Rule here yet");
    expect(testRouter.replace).not.toHaveBeenCalled();
    await act(async () => pinDraftCopy(maker.id, "create"));
    expect(testRouter.replace).toHaveBeenCalledExactlyOnceWith(
      CREATE_ROUTES.createFirstStep,
    );
    resetDraftAccount();
    window.history.replaceState(null, "", "/");
  });

  it("opens the Rule finished in this browser when the tab holds none", async () => {
    const draft = JSON.stringify({ title: "Juniper Street Food Share" });
    localStorage.setItem(CREATE_FLOW_ANONYMOUS_KEY, draft);
    fetchRuleInThisBrowser.mockResolvedValue({ ok: true, ruleId: "rule-7" });
    render(<CompletedScreen />);
    expect(screen.getByRole("status")).toHaveTextContent(/^Loading your Rule$/);
    await waitFor(() =>
      expect(testRouter.replace).toHaveBeenCalledExactlyOnceWith(
        "/create/completed?ruleId=rule-7",
      ),
    );
    expect(
      screen.queryByText("No finished Rule here yet"),
    ).not.toBeInTheDocument();
    expect(localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY)).toBe(draft);
  });

  it("asks for no other Rule when the tab or the address has one", async () => {
    storeRule();
    const { unmount } = render(<CompletedScreen />);
    await screen.findByText("Fixture value title");
    unmount();
    sessionStorage.removeItem(CREATE_FLOW_LAST_PUBLISHED_KEY);
    fetchPublishedRuleDetail.mockReturnValue(new Promise(() => {}));
    mockSearchParams({ ruleId: "rule-owned" });
    render(<CompletedScreen />);
    await waitFor(() => expect(fetchPublishedRuleDetail).toHaveBeenCalled());
    expect(fetchRuleInThisBrowser).not.toHaveBeenCalled();
  });

  it("says when the Rule did not load, and asks again", async () => {
    localStorage.setItem(
      CREATE_FLOW_ANONYMOUS_KEY,
      JSON.stringify({ title: "Juniper Street Food Share" }),
    );
    fetchRuleInThisBrowser.mockResolvedValue({ ok: false });
    render(<CompletedScreen />);
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Your Rule did not load",
      }),
    ).toBeInTheDocument();
    expect(document.title).toBe("Your Rule did not load — CommunityRule");
    expect(
      screen.queryByText("No finished Rule here yet"),
    ).not.toBeInTheDocument();
    expect(testRouter.replace).not.toHaveBeenCalled();

    let answer: (_value: unknown) => void = () => {};
    fetchRuleInThisBrowser.mockReturnValue(
      new Promise((resolve) => {
        answer = resolve;
      }),
    );
    const again = screen.getByRole("button", { name: "Try again" });
    again.focus();
    fireEvent.click(again);
    await waitFor(() =>
      expect(fetchRuleInThisBrowser).toHaveBeenCalledTimes(2),
    );
    expect(again).toHaveFocus();
    expect(again).toHaveTextContent("Loading your Rule");
    await act(async () => answer({ ok: false }));
    expect(again).toHaveTextContent("Try again");

    fetchRuleInThisBrowser.mockResolvedValue({ ok: true, ruleId: "rule-7" });
    fireEvent.click(again);
    await waitFor(() =>
      expect(testRouter.replace).toHaveBeenCalledExactlyOnceWith(
        "/create/completed?ruleId=rule-7",
      ),
    );
  });

  it("opens no other Rule after the one to edit is gone", async () => {
    mockSearchParams({ closed: "1" });
    fetchRuleInThisBrowser.mockResolvedValue({ ok: true, ruleId: "rule-7" });
    render(<CompletedScreen />);
    expect(
      await screen.findByText("No finished Rule here yet"),
    ).toBeInTheDocument();
    expect(fetchRuleInThisBrowser).not.toHaveBeenCalled();
    expect(testRouter.replace).not.toHaveBeenCalled();
  });

  it("draws gray shapes while another Rule is loading, and none after", async () => {
    storeRule();
    fetchPublishedRuleDetail.mockReturnValue(new Promise(() => {}));
    mockSearchParams({ ruleId: "rule-owned" });
    const { container } = render(<CompletedScreen />);
    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
    expect(screen.queryByText("Fixture value title")).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(/^Loading your Rule$/);
    expect(screen.getByRole("status")).toHaveClass("sr-only");
    expect(container.querySelector(".motion-late")).toHaveAttribute(
      "aria-hidden",
      "true",
    );

    act(() =>
      writeLastPublishedRule({ ...storedRuleFixture, id: "rule-owned" }),
    );
    expect(
      await screen.findByRole("heading", { level: 1 }),
    ).toBeInTheDocument();
    expect(container.querySelector(".motion-late")).toBeNull();
  });

  it("draws the page in the Rule's own color, with its logo", () => {
    storeRule({
      document: {
        ...storedRuleFixture.document,
        surfaceColor: "hsl(200, 60%, 80%)",
        communityAvatarUrl: LOGO_URL,
      },
    });
    const { container } = render(<CompletedScreen />);
    expect(
      container
        .querySelector<HTMLElement>(".section-tint")
        ?.style.getPropertyValue("--section-surface"),
    ).toBe(ruleSurfaceColor({ surfaceColor: "hsl(200, 60%, 80%)" }));
    expect(container.querySelector(`img[src="${LOGO_URL}"]`)).not.toBeNull();
  });

  it("keeps the heading in place while the Rule column scrolls", () => {
    sessionStorage.setItem(
      CREATE_FLOW_LAST_PUBLISHED_KEY,
      JSON.stringify(storedRuleFixture),
    );
    render(<CompletedScreen />);
    const heading = screen.getByRole("heading", {
      name: "Fixture Community Rule",
    });
    const ruleColumn = screen.getByRole("region", {
      name: "Fixture Community Rule’s Rule",
    });
    expect(ruleColumn).toHaveClass("tall:lg:overflow-y-auto");
    expect(ruleColumn).toContainElement(
      screen.getByText("Fixture value title"),
    );
    expect(ruleColumn).not.toContainElement(heading);
    const status = screen.getByText("Not yet agreed");
    expect(ruleColumn).not.toContainElement(status);
    expect(
      heading.compareDocumentPosition(status) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("offers Ask an organizer under the finished Rule", () => {
    sessionStorage.setItem(
      CREATE_FLOW_LAST_PUBLISHED_KEY,
      JSON.stringify(storedRuleFixture),
    );
    render(<CompletedScreen />);
    const link = screen.getByRole("link", {
      name: "Tell an organizer what changed.",
    });
    expect(link).toHaveAttribute("href", "/#ask-organizer");
    expect(
      screen.getByText("Fixture channel").compareDocumentPosition(link) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("renders header and document from sessionStorage", () => {
    sessionStorage.setItem(
      CREATE_FLOW_LAST_PUBLISHED_KEY,
      JSON.stringify(storedRuleFixture),
    );
    render(<CompletedScreen />);
    expect(
      screen.getByRole("heading", {
        name: "Fixture Community Rule",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("A short summary for tests.")).toBeInTheDocument();
    for (const name of ["Values", "Communication"]) {
      expect(
        within(screen.getByRole("heading", { level: 2, name })).getByRole(
          "button",
        ),
      ).toHaveAttribute("aria-expanded", "false");
      expect(screen.queryByRole("link", { name })).not.toBeInTheDocument();
    }
    expect(screen.getByText("Fixture value title")).toBeInTheDocument();
  });

  it("does not show post-publish toast without celebrate query", () => {
    storeRule();
    render(<CompletedScreen />);
    expect(screen.queryByText("Your sketch is ready")).not.toBeInTheDocument();
    expect(
      screen.queryByText(
        "This is what your community will see. Talk it through together to make it your Rule.",
      ),
    ).not.toBeInTheDocument();
  });

  it("shows copy-ready toast when copied query is set", () => {
    sessionStorage.setItem(
      CREATE_FLOW_LAST_PUBLISHED_KEY,
      JSON.stringify({
        ...storedRuleFixture,
        copiedFromTitle: "Juniper Street Food Share",
      }),
    );
    mockSearchParams({ copied: "1" });
    render(<CompletedScreen />);
    expect(screen.getByText("Your copy is ready")).toBeInTheDocument();
    expect(
      screen.getByText(
        "It started from Juniper Street Food Share’s Rule. Read it through and change what does not fit before you invite your members.",
      ),
    ).toBeInTheDocument();
  });

  it("shows post-publish toast in status region when celebrate query is set", () => {
    storeRule();
    mockSearchParams({
      [CREATE_FLOW_COMPLETED_CELEBRATE_QUERY]:
        CREATE_FLOW_COMPLETED_CELEBRATE_VALUE,
    });
    render(<CompletedScreen />);
    expect(screen.getByText("Your sketch is ready")).toBeInTheDocument();
    expect(
      screen.getByText(
        "This is what your community will see. Talk it through together to make it your Rule.",
      ),
    ).toBeInTheDocument();
    const statusRegions = screen.getAllByRole("status");
    expect(statusRegions.length).toBeGreaterThanOrEqual(1);
    expect(
      statusRegions.some((el) =>
        el.textContent?.includes("Your sketch is ready"),
      ),
    ).toBe(true);
  });

  it.each([
    [{ ruleId: "rule-owned", saved: "1" }, 1],
    [{ ruleId: "rule-owned" }, 0],
  ])("says that changes are saved only after a save: %j", async (query, n) => {
    fetchPublishedRuleDetail.mockResolvedValue({
      viewerIsOwner: true,
      rule: {
        id: "rule-owned",
        title: "QA Tenants Union",
        summary: "How we share the building.",
        document: storedRuleFixture.document,
        createdAt: "2026-11-01T00:00:00.000Z",
      },
    });
    mockSearchParams(query);
    render(<CompletedScreen />);

    await screen.findByRole("heading", { name: "QA Tenants Union" });
    expect(screen.queryAllByText("Your changes are saved")).toHaveLength(n);
    expect(
      screen.queryAllByText(
        "Everyone who can read your Rule sees them. Downloads show them too.",
      ),
    ).toHaveLength(n);
  });

  it("loads an owned Rule from ?ruleId= and stores it", async () => {
    fetchPublishedRuleDetail.mockResolvedValue({
      viewerIsOwner: true,
      rule: {
        id: "rule-owned",
        title: "QA Tenants Union",
        summary: "How we share the building.",
        document: storedRuleFixture.document,
        createdAt: "2026-11-01T00:00:00.000Z",
      },
    });
    mockSearchParams({ ruleId: "rule-owned" });
    render(<CompletedScreen />);

    expect(
      await screen.findByRole("heading", { name: "QA Tenants Union" }),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(window.location.pathname).toBe("/create/completed");
    });
    const stored = JSON.parse(
      sessionStorage.getItem(CREATE_FLOW_LAST_PUBLISHED_KEY) ?? "null",
    );
    expect(stored).toMatchObject({
      id: "rule-owned",
      title: "QA Tenants Union",
    });
  });

  it.each([
    [{ ruleId: "rule-owned", share: "1" }, 1],
    [{ ruleId: "rule-owned" }, 0],
  ])(
    "opens Share for %o %i times, once the Rule is here",
    async (query, times) => {
      const openShare = vi.fn(() =>
        expect(
          sessionStorage.getItem(CREATE_FLOW_LAST_PUBLISHED_KEY),
        ).toContain("rule-owned"),
      );
      fetchPublishedRuleDetail.mockResolvedValue({
        viewerIsOwner: true,
        rule: { ...storedRuleFixture, id: "rule-owned" },
      });
      mockSearchParams(query);
      render(
        <CompletedNoticeContext.Provider
          value={{ showNotice: vi.fn(), openShare }}
        >
          <CompletedScreen />
        </CompletedNoticeContext.Provider>,
      );
      await screen.findByRole("heading", { name: storedRuleFixture.title });
      expect(openShare).toHaveBeenCalledTimes(times);
    },
  );

  it("deletes what Share kept when this person cannot edit the Rule", async () => {
    localStorage.setItem("createFlow.keptShare", "{}");
    const openShare = vi.fn();
    fetchPublishedRuleDetail.mockResolvedValue({
      viewerIsOwner: false,
      rule: { ...storedRuleFixture, id: "rule-owned" },
    });
    mockSearchParams({ ruleId: "rule-owned", share: "1" });
    render(
      <CompletedNoticeContext.Provider
        value={{ showNotice: vi.fn(), openShare }}
      >
        <CompletedScreen />
      </CompletedNoticeContext.Provider>,
    );
    await waitFor(() =>
      expect(localStorage.getItem("createFlow.keptShare")).toBeNull(),
    );
    expect(openShare).not.toHaveBeenCalled();
  });

  it("shows the guest claim hint under the description, above the status box", () => {
    sessionStorage.setItem(
      CREATE_FLOW_LAST_PUBLISHED_KEY,
      JSON.stringify({
        ...storedRuleFixture,
        guestBanner: "claimHint",
      }),
    );
    render(<CompletedScreen />);
    const banner = screen.getByText("Log in to save this Rule");
    expect(banner.closest("[class*='fixed']")).toBeNull();
    const heading = screen.getByRole("heading", { level: 1 });
    const status = screen.getByText("Not yet agreed");
    expect(heading.closest(".title-column")).toContainElement(banner);
    for (const [first, second] of [
      [heading, banner],
      [banner, status],
    ])
      expect(
        first.compareDocumentPosition(second) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
  });

  it("says who can edit once, in the offer to log in or in the status box", () => {
    const line = completed.onlyThisBrowserCanEdit;
    storeRule({ guestBanner: "claimHint" });
    const { unmount } = render(<CompletedScreen />);
    expect(screen.getAllByText(line)).toHaveLength(1);
    const offer = screen.getByRole("alert");
    expect(within(offer).getByText(line)).toBeInTheDocument();
    fireEvent.click(within(offer).getByRole("button", { name: /close/i }));
    expect(screen.getAllByText(line)).toHaveLength(1);
    unmount();

    storeRule({ guestBanner: "invitesSkipped" });
    render(<CompletedScreen />);
    expect(
      within(screen.getByRole("alert")).queryByText(line),
    ).not.toBeInTheDocument();
    expect(screen.getAllByText(line)).toHaveLength(1);
  });

  it("opens the login dialog from the guest claim hint", async () => {
    storeRule({ guestBanner: "claimHint" });
    render(<CompletedScreen />);
    fireEvent.click(screen.getByRole("button", { name: "Log in" }));
    expect(await screen.findByRole("dialog")).toHaveTextContent(
      "Log in to keep this Rule on your profile",
    );
  });

  it("does not bring a closed guest notice back", () => {
    storeRule({ guestBanner: "claimHint" });
    render(<CompletedScreen />);
    fireEvent.click(
      within(screen.getByRole("alert")).getByRole("button", { name: /close/i }),
    );
    expect(
      screen.queryByText("Log in to save this Rule"),
    ).not.toBeInTheDocument();
    expect(
      JSON.parse(
        sessionStorage.getItem(CREATE_FLOW_LAST_PUBLISHED_KEY) ?? "null",
      ),
    ).toEqual(storedRuleFixture);
  });

  describe("a fresh copy", () => {
    const copy = {
      copiedFromTitle: "Juniper Street Food Share",
      finishedAt: "2026-12-20T12:00:00.000Z",
    };

    it("says who can edit and see it, in lavender, with no agreement box", () => {
      storeRule(copy);
      const { container } = render(<CompletedScreen />);
      expect(
        container
          .querySelector<HTMLElement>(".section-tint")
          ?.style.getPropertyValue("--section-surface"),
      ).toBe("var(--color-surface-invert-brand-lavender)");
      // One copy of the facts shows at a time, by the width of the window.
      const facts = screen.getAllByText("Only you for now");
      expect(
        facts.map((fact) => fact.closest(".max-lg\\:hidden, .lg\\:hidden")),
      ).toEqual([
        container.querySelector(".max-lg\\:hidden:has(dl)"),
        container.querySelector(".lg\\:hidden:has(dl)"),
      ]);
      expect(
        screen.getAllByText(formatInviteLastChanged(copy.finishedAt)),
      ).toHaveLength(2);
      expect(screen.queryByText("Not yet agreed")).not.toBeInTheDocument();
      expect(
        screen.queryByRole("link", { name: "Tell an organizer what changed." }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole("link", { name: "Values" }),
      ).not.toBeInTheDocument();
    });

    it("of a Rule with its own dark color is lavender with dark text", () => {
      const { title, document } = useCasesCompletedRules.mutualAidColorado;
      storeRule({ ...copy, copiedFromTitle: title, document });
      const { container } = render(<CompletedScreen />);
      expect(screen.getAllByText("Big decisions").length).toBeGreaterThan(0);
      expect(
        container
          .querySelector<HTMLElement>(".section-tint")
          ?.style.getPropertyValue("--section-surface"),
      ).toBe("var(--color-surface-invert-brand-lavender)");
      expect(
        container.querySelector(".section-white-text, .button-white"),
      ).toBeNull();
    });

    it("takes the copy to the invitation step", async () => {
      storeRule(copy);
      render(<CompletedScreen />);
      const [invite] = screen.getAllByRole("button", {
        name: "Invite your members",
      });
      fireEvent.click(invite!);
      await waitFor(() => {
        expect(testRouter.push).toHaveBeenCalledWith(
          "/create/confirm-stakeholders?manageStakeholders=1&reviewReturn=completed",
        );
      });
    });

    it("offers to add a description only when there is none", async () => {
      storeRule({ ...copy, summary: null });
      const { unmount } = render(<CompletedScreen />);
      fireEvent.click(
        screen.getByRole("button", {
          name: "Add a description of your community",
        }),
      );
      await waitFor(() => {
        expect(testRouter.push).toHaveBeenCalledWith(
          "/create/community-context?reviewReturn=completed",
        );
      });
      unmount();

      storeRule(copy);
      render(<CompletedScreen />);
      expect(
        screen.queryByRole("button", {
          name: "Add a description of your community",
        }),
      ).not.toBeInTheDocument();
    });
  });

  it("sends a non-owner ?ruleId= load to the reader page", async () => {
    fetchPublishedRuleDetail.mockResolvedValue({
      viewerIsOwner: false,
      rule: {
        id: "rule-other",
        title: "Someone else's Rule",
        summary: null,
        document: storedRuleFixture.document,
      },
    });
    mockSearchParams({ ruleId: "rule-other" });
    render(<CompletedScreen />);

    await waitFor(() => {
      expect(testRouter.replace).toHaveBeenCalledWith("/rules/rule-other");
    });
    expect(sessionStorage.getItem(CREATE_FLOW_LAST_PUBLISHED_KEY)).toBeNull();
  });

  it("shows not yet agreed and tells the maker who can edit", () => {
    sessionStorage.setItem(
      CREATE_FLOW_LAST_PUBLISHED_KEY,
      JSON.stringify({
        ...storedRuleFixture,
        ownerEmail: "maya@example.org",
      }),
    );
    render(<CompletedScreen />);
    expect(screen.getByText("Not yet agreed")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Add the date your community agreed to this Rule and how it agreed.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Add the date you agreed" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Only you can edit this Rule, logged in as maya@example.org.",
      ),
    ).toBeInTheDocument();
  });

  it("tells a maker who is not logged in that only this browser can edit", () => {
    sessionStorage.setItem(
      CREATE_FLOW_LAST_PUBLISHED_KEY,
      JSON.stringify(storedRuleFixture),
    );
    render(<CompletedScreen />);
    expect(
      screen.getByText(
        "Only you can edit this Rule, in this browser. We delete it thirty days after you finish unless you log in and add it to your account.",
      ),
    ).toBeInTheDocument();
  });

  it("saves agreement fields and shows the date", async () => {
    patchRuleAgreement.mockResolvedValue({
      ok: true,
      agreement: {
        recorded: true,
        date: "25 April 2027",
        how: "Show of hands",
      },
    });
    sessionStorage.setItem(
      CREATE_FLOW_LAST_PUBLISHED_KEY,
      JSON.stringify({
        ...storedRuleFixture,
        ownerEmail: "maya@example.org",
      }),
    );
    render(<CompletedScreen />);
    fireEvent.click(
      screen.getByRole("button", { name: "Add the date you agreed" }),
    );
    expect(
      await screen.findByRole("heading", { name: "When and how you agreed" }),
    ).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Date your community agreed"), {
      target: { value: "25 April 2027" },
    });
    fireEvent.change(screen.getByLabelText("How your community agreed"), {
      target: { value: "Show of hands" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Agreed 25 April 2027")).toBeInTheDocument();
    expect(screen.getByText("Show of hands")).toBeInTheDocument();
    expect(patchRuleAgreement).toHaveBeenCalledWith("rule-fixture-1", {
      date: "25 April 2027",
      how: "Show of hands",
    });
  });

  const agreementField = (name: "date" | "how") =>
    screen.getByLabelText(
      name === "date"
        ? "Date your community agreed"
        : "How your community agreed",
    );

  it("asks for a date or words, and sends nothing, when both are empty", async () => {
    storeRule();
    render(<CompletedScreen />);
    fireEvent.click(
      screen.getByRole("button", { name: "Add the date you agreed" }),
    );
    fireEvent.change(agreementField("how"), { target: { value: "   " } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    const line = "Add the date or how your community agreed.";
    expect(screen.getByRole("dialog")).toHaveTextContent(line);
    expect(patchRuleAgreement).not.toHaveBeenCalled();
    fireEvent.change(agreementField("how"), { target: { value: "By vote" } });
    expect(screen.queryByText(line)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    fireEvent.click(screen.getByRole("button", { name: "Discard" }));
    expect(screen.getByText("Not yet agreed")).toBeInTheDocument();
  });

  it("opens a saved agreement again, and clearing both takes it back", async () => {
    storeRule({
      agreement: { recorded: true, date: "25 April 2027", how: "By vote" },
    });
    patchRuleAgreement.mockResolvedValue({
      ok: true,
      agreement: { recorded: false, date: null, how: null },
    });
    render(<CompletedScreen />);
    fireEvent.click(
      screen.getByRole("button", { name: "Change the date you agreed" }),
    );
    expect(agreementField("date")).toHaveValue("25 April 2027");
    expect(agreementField("how")).toHaveValue("By vote");
    fireEvent.change(agreementField("date"), { target: { value: "" } });
    fireEvent.change(agreementField("how"), { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Not yet agreed")).toBeInTheDocument();
    expect(patchRuleAgreement).toHaveBeenCalledWith("rule-fixture-1", {
      date: "",
      how: "",
    });
    const stored = JSON.parse(
      sessionStorage.getItem(CREATE_FLOW_LAST_PUBLISHED_KEY) as string,
    );
    expect(stored.agreement.recorded).toBe(false);
  });

  it("asks for a new date once the Rule changed, with both fields empty", async () => {
    storeRule({
      agreement: {
        recorded: true,
        date: "25 April 2027",
        how: "By vote",
        changed: true,
      },
    });
    patchRuleAgreement.mockResolvedValue({
      ok: true,
      agreement: {
        recorded: true,
        date: "2 May 2027",
        how: null,
        changed: false,
      },
    });
    render(<CompletedScreen />);
    expect(
      screen.getByText("Changed since your community agreed on 25 April 2027"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Talk the changes through, then add the date your community agreed to them.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText("By vote")).not.toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Add the date you agreed again" }),
    );
    expect(agreementField("date")).toHaveValue("");
    expect(agreementField("how")).toHaveValue("");
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(screen.getByRole("dialog")).toHaveTextContent(
      "Add the date or how your community agreed.",
    );
    expect(patchRuleAgreement).not.toHaveBeenCalled();
    fireEvent.change(agreementField("date"), {
      target: { value: "2 May 2027" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Agreed 2 May 2027")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Change the date you agreed" }),
    ).toBeInTheDocument();
  });

  it("leaves the date out when only words were recorded", () => {
    storeRule({
      agreement: { recorded: true, date: null, how: "By vote", changed: true },
    });
    render(<CompletedScreen />);
    expect(
      screen.getByText("Changed since your community agreed"),
    ).toBeInTheDocument();
  });

  it("says who sees the date after a save, and nothing after clearing", async () => {
    storeRule();
    const showNotice = vi.fn();
    patchRuleAgreement.mockResolvedValueOnce({
      ok: true,
      agreement: { recorded: true, date: "25 April 2027", how: null },
    });
    render(
      <CompletedNoticeContext.Provider
        value={{ showNotice, openShare: vi.fn() }}
      >
        <CompletedScreen />
      </CompletedNoticeContext.Provider>,
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Add the date you agreed" }),
    );
    fireEvent.change(agreementField("date"), {
      target: { value: "25 April 2027" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await screen.findByText("Agreed 25 April 2027");
    expect(showNotice).toHaveBeenLastCalledWith(
      "agreement",
      expect.objectContaining({
        title: "Date saved",
        description:
          "Everyone who can read your Rule sees it. Downloads show it too.",
      }),
    );

    patchRuleAgreement.mockResolvedValueOnce({
      ok: true,
      agreement: { recorded: false, date: null, how: null },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Change the date you agreed" }),
    );
    fireEvent.change(agreementField("date"), { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await screen.findByText("Not yet agreed");
    expect(showNotice).toHaveBeenLastCalledWith("agreement", null);
  });

  describe("while the date is being saved", () => {
    const saveSlowly = async () => {
      storeRule();
      const showNotice = vi.fn();
      let respond = (_result: object) => {};
      patchRuleAgreement.mockReturnValueOnce(
        new Promise((resolve) => {
          respond = resolve;
        }),
      );
      const { unmount } = render(
        <CompletedNoticeContext.Provider
          value={{ showNotice, openShare: vi.fn() }}
        >
          <CompletedScreen />
        </CompletedNoticeContext.Provider>,
      );
      fireEvent.click(
        screen.getByRole("button", { name: "Add the date you agreed" }),
      );
      fireEvent.change(agreementField("date"), {
        target: { value: "25 April 2027" },
      });
      fireEvent.click(screen.getByRole("button", { name: "Save" }));
      return {
        showNotice,
        unmount,
        answer: (result: object) => act(async () => respond(result)),
      };
    };
    const SAVED = {
      ok: true,
      agreement: { recorded: true, date: "25 April 2027", how: null },
    };

    it("stays open on Escape", async () => {
      const { answer } = await saveSlowly();
      fireEvent.keyDown(document, { key: "Escape" });
      expect(agreementField("date")).toBeInTheDocument();
      await answer({ ok: false, status: 401 });
      expect(await screen.findByText(/^That did not save/)).toBeInTheDocument();
      expect(agreementField("date")).toHaveValue("25 April 2027");
    });

    it("keeps the date with its own Rule after leaving, without a notice", async () => {
      const { answer, unmount, showNotice } = await saveSlowly();
      unmount();
      await answer(SAVED);
      expect(readLastPublishedRule()).toMatchObject({
        id: storedRuleFixture.id,
        agreement: SAVED.agreement,
      });
      expect(showNotice).not.toHaveBeenCalled();
    });

    it("leaves a Rule opened since as it is", async () => {
      const { answer, unmount } = await saveSlowly();
      unmount();
      storeRule({ id: "rule-fixture-2", title: "Cedar Tenants" });
      await answer(SAVED);
      const stored = readLastPublishedRule();
      expect(stored?.id).toBe("rule-fixture-2");
      expect(stored?.agreement?.recorded ?? false).toBe(false);
    });

    it("opens nothing after leaving when the login has ended", async () => {
      const { answer, unmount, showNotice } = await saveSlowly();
      unmount();
      await answer({ ok: false, status: 401 });
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(showNotice).not.toHaveBeenCalled();
    });
  });

  it("puts its own notice away once the layout shows a newer one", () => {
    storeRule();
    mockSearchParams({ celebrate: "1" });
    const page = (title?: string) => (
      <CreateFlowToastProvider>
        <CompletedScreen />
        {title ? <CreateFlowToast status="positive" title={title} /> : null}
      </CreateFlowToastProvider>
    );
    const view = render(page());
    expect(screen.getByText("Your sketch is ready")).toBeInTheDocument();
    view.rerender(page("Date saved"));
    expect(screen.getByText("Date saved")).toBeInTheDocument();
    expect(screen.queryByText("Your sketch is ready")).not.toBeInTheDocument();
    view.rerender(page());
    expect(screen.queryByText("Your sketch is ready")).not.toBeInTheDocument();
  });

  it("shows edited words from session without waiting for a reload", async () => {
    sessionStorage.setItem(
      CREATE_FLOW_LAST_PUBLISHED_KEY,
      JSON.stringify({
        ...storedRuleFixture,
        title: "Words after the edit",
        document: {
          sections: [
            {
              categoryName: "Values",
              entries: [
                {
                  title: "Edited value",
                  body: "New body after save.",
                },
              ],
            },
          ],
        },
      }),
    );
    fetchPublishedRuleDetail.mockResolvedValue({
      viewerIsOwner: true,
      rule: {
        id: "rule-fixture-1",
        title: "Words after the edit",
        summary: "A short summary for tests.",
        document: {
          sections: [
            {
              categoryName: "Values",
              entries: [
                {
                  title: "Edited value",
                  body: "New body after save.",
                },
              ],
            },
          ],
        },
        ownerEmail: "maya@example.org",
        agreement: { recorded: false, date: null, how: null },
      },
    });
    mockSearchParams({ ruleId: "rule-fixture-1" });
    render(<CompletedScreen />);
    expect(
      screen.getByRole("heading", { name: "Words after the edit" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Edited value")).toBeInTheDocument();
    await waitFor(() => {
      expect(fetchPublishedRuleDetail).toHaveBeenCalledWith("rule-fixture-1");
    });
  });
});
