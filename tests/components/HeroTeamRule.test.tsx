import { beforeEach, describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import {
  act,
  renderWithProviders as render,
  screen,
  waitFor,
  within,
} from "../utils/test-utils";
import { MessagesProvider } from "../../app/contexts/MessagesContext";
import marketingMessages from "../../messages/en/marketing";
import HeroBanner from "../../app/components/sections/HeroBanner";
import { readLastPublishedRule } from "../../lib/create/lastPublishedRule";
import { TEAM_RULE_SECTIONS, TEAM_RULE_TITLE } from "../../lib/create/teamRule";

const api = vi.hoisted(() => ({
  copyTeamRule: vi.fn(),
  fetchAuthSession: vi.fn(),
}));
const openLogin = vi.hoisted(() => vi.fn());
const push = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({ push }),
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("../../lib/create/copyRequests", () => ({
  copyTeamRule: api.copyTeamRule,
}));
vi.mock("../../lib/create/loginRequests", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  fetchAuthSession: api.fetchAuthSession,
}));
vi.mock("../../app/contexts/AuthModalContext", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useAuthModal: () => ({ openLogin, closeLogin: vi.fn() }),
}));

const PARTS = TEAM_RULE_SECTIONS.flatMap((section) => section.entries);

describe("the team's Rule chips on Home", () => {
  it.each(PARTS)(
    "opens $title with its own text and gives focus back",
    async ({ title, body }) => {
      render(<HeroBanner title="Test" />);
      const user = userEvent.setup();
      const chip = screen.getByRole("button", { name: `Open ${title}` });
      chip.focus();
      await user.keyboard("{Enter}");
      expect(screen.getByRole("dialog", { name: title })).toHaveTextContent(
        body,
      );
      await user.keyboard("{Escape}");
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(chip).toHaveFocus();
    },
  );
});

describe("the team's whole Rule on Home", () => {
  const OPEN_RULE = `Open ${TEAM_RULE_TITLE}’s Rule`;

  beforeEach(() => {
    render(<HeroBanner title="Test" />);
  });

  it("opens from the Rule's name", async () => {
    const name = screen.getByRole("button", { name: OPEN_RULE });
    expect(name).toHaveTextContent(TEAM_RULE_TITLE);
    expect(
      screen.getByRole("heading", { level: 2, name: TEAM_RULE_TITLE }),
    ).toContainElement(name);
    await userEvent.click(name);
    const dialog = screen.getByRole("dialog", { name: TEAM_RULE_TITLE });
    expect(within(dialog).getByText(TEAM_RULE_TITLE[0])).toBeInTheDocument();
  });

  it("does nothing on a press between two chips", async () => {
    const card = screen.getByRole("article");
    await userEvent.click(card);
    await userEvent.click(screen.getByText("Values"));
    await userEvent.click(
      screen.getByRole("button", { name: "Open Craft" }).parentElement!,
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("moves focus into the Rule and keeps it there", async () => {
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: OPEN_RULE }));
    const dialog = screen.getByRole("dialog");
    expect(dialog).toContainElement(document.activeElement as HTMLElement);
    await user.tab();
    expect(dialog).toContainElement(document.activeElement as HTMLElement);
    await user.tab({ shift: true });
    expect(dialog).toContainElement(document.activeElement as HTMLElement);
  });

  it("closes with Escape and gives focus back to the name", async () => {
    const user = userEvent.setup();
    const name = screen.getByRole("button", { name: OPEN_RULE });
    name.focus();
    await user.keyboard("{Enter}");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(name).toHaveFocus();
  });

  it("closes with the logo, whose link is the page behind it", async () => {
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: OPEN_RULE }));
    const logo = within(screen.getByRole("dialog")).getByRole("link");
    expect(logo).toHaveAttribute("href", "/");
    await user.click(logo);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("closes with the back button", async () => {
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: OPEN_RULE }));
    await user.click(screen.getByRole("button", { name: "Back to Home" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});

describe("Make a copy of the team's Rule", () => {
  const openRuleAndCopy = async (session: object) => {
    vi.clearAllMocks();
    sessionStorage.clear();
    api.fetchAuthSession.mockResolvedValue(session);
    // Home's layout sends fewer words than the app's.
    const { unmount } = render(
      <MessagesProvider messages={marketingMessages}>
        <HeroBanner title="Test" />
      </MessagesProvider>,
    );
    const user = userEvent.setup();
    await user.click(
      screen.getByRole("button", { name: `Open ${TEAM_RULE_TITLE}’s Rule` }),
    );
    const rule = screen.getByRole("dialog", { name: TEAM_RULE_TITLE });
    const button = within(rule).getByRole("button", { name: /^Make a copy/ });
    await user.click(button);
    return { user, rule, button, unmount };
  };
  const LOGGED_IN = { user: { id: "u1", email: "maker@example.org" } };
  const confirmCopy = () =>
    within(
      screen.getByRole("dialog", { name: "Make a copy for your community" }),
    ).getByRole("button", { name: "Make a copy" });

  it("asks for a name, then opens Copy ready", async () => {
    const { user } = await openRuleAndCopy(LOGGED_IN);
    api.copyTeamRule.mockResolvedValue({
      ok: true,
      id: "rule-copy",
      title: "Cedar Tenants",
      summary: null,
      document: { sections: TEAM_RULE_SECTIONS },
      copiedFromTitle: TEAM_RULE_TITLE,
      copiedNameHit: null,
    });
    await user.type(
      screen.getByLabelText("What is your community called?"),
      "Cedar Tenants",
    );
    await user.click(confirmCopy());
    expect(api.copyTeamRule).toHaveBeenCalledExactlyOnceWith(
      "Cedar Tenants",
      null,
    );
    expect(push).toHaveBeenCalledWith("/create/completed?copied=1");
  });

  it("has a field for the logo", async () => {
    await openRuleAndCopy(LOGGED_IN);
    expect(screen.getByText("Add a logo")).toBeVisible();
    expect(
      screen.getByRole("button", { name: /^Upload/ }),
    ).toHaveAccessibleDescription(
      "Optional. A simple logo or graphic works best.",
    );
  });

  it("says Copying while the copy is made, and stays open", async () => {
    const { user, rule } = await openRuleAndCopy(LOGGED_IN);
    const [dialog] = screen
      .getAllByRole("dialog")
      .filter((candidate) => candidate !== rule);
    let fail = (_result: object) => {};
    api.copyTeamRule.mockReturnValue(
      new Promise((resolve) => {
        fail = resolve;
      }),
    );
    await user.type(
      within(dialog!).getByLabelText("What is your community called?"),
      "Cedar Tenants",
    );
    const confirm = within(dialog!).getByRole("button", {
      name: "Make a copy",
    });
    await user.click(confirm);
    await waitFor(() => expect(confirm).toHaveAccessibleName("Copying"));
    expect(confirm).toHaveFocus();
    expect(
      within(dialog!).getByRole("button", { name: "Cancel" }),
    ).toBeDisabled();
    await user.keyboard("{Escape}");
    expect(dialog).toBeInTheDocument();

    act(() => fail({ ok: false, status: 500 }));
    await waitFor(() => expect(confirm).toHaveAccessibleName("Make a copy"));
    expect(
      within(dialog!).getByRole("button", { name: "Cancel" }),
    ).toBeEnabled();
  });

  it.each([
    ["the login has ended", { ok: false, status: 401 }],
    [
      "the copy is made",
      {
        ok: true,
        id: "rule-copy",
        title: "Cedar Tenants",
        summary: null,
        document: { sections: TEAM_RULE_SECTIONS },
        copiedFromTitle: TEAM_RULE_TITLE,
        copiedNameHit: null,
      },
    ],
  ])("opens nothing after leaving the page when %s", async (_name, answer) => {
    const { user, unmount } = await openRuleAndCopy(LOGGED_IN);
    let respond = (_result: object) => {};
    api.copyTeamRule.mockReturnValue(
      new Promise((resolve) => {
        respond = resolve;
      }),
    );
    await user.type(
      screen.getByLabelText("What is your community called?"),
      "Cedar Tenants",
    );
    await user.click(confirmCopy());
    unmount();
    await act(async () => respond(answer));
    expect(openLogin).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
    expect(readLastPublishedRule()).toBeNull();
  });

  it("asks nobody to log in once the Rule is closed", async () => {
    let respond = (_session: object) => {};
    const session = new Promise((resolve) => {
      respond = resolve;
    });
    const { user } = await openRuleAndCopy(session);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await act(async () => respond({ user: null }));
    expect(openLogin).not.toHaveBeenCalled();
  });

  it.each([
    [
      { status: 429, retryAfterMs: 42_000 },
      "You just made a copy. Wait a minute and try again.",
    ],
    [{ status: 404 }, "This Rule is gone. Reload the page."],
    [{ status: 500 }, "Could not make a copy. Try again."],
  ])("says why there is no copy after %j", async (failure, words) => {
    const { user } = await openRuleAndCopy(LOGGED_IN);
    api.copyTeamRule.mockResolvedValue({
      ok: false,
      error: "Words of the server",
      ...failure,
    });
    await user.type(
      screen.getByLabelText("What is your community called?"),
      "Cedar Tenants",
    );
    await user.click(confirmCopy());
    expect(await screen.findByText(words)).toBeInTheDocument();
    expect(screen.queryByText("Words of the server")).not.toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
  });

  it("goes back to the Rule with Escape", async () => {
    const { user, rule, button } = await openRuleAndCopy(LOGGED_IN);
    expect(screen.getAllByRole("dialog")).toHaveLength(2);
    await user.keyboard("{Escape}");
    expect(screen.getAllByRole("dialog")).toEqual([rule]);
    expect(button).toHaveFocus();
  });

  it("asks a guest to log in", async () => {
    await openRuleAndCopy({ user: null });
    expect(openLogin).toHaveBeenCalledWith({ nextPath: "/" });
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
  });

  it("says so when the login could not be checked", async () => {
    await openRuleAndCopy({ user: null, failed: true });
    expect(
      await screen.findByText("Could not make a copy"),
    ).toBeInTheDocument();
    expect(openLogin).not.toHaveBeenCalled();
  });
});

describe("the team's Rule from the database", () => {
  const stored = (body: string) =>
    Promise.resolve([
      { categoryName: "Values", entries: [{ title: "Craft", body }] },
    ]);

  it("takes the place of the built-in copy", async () => {
    render(
      <HeroBanner title="Test" storedRuleSections={stored("Newer words.")} />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Open Craft" }));
    expect(await screen.findByText("Newer words.")).toBeInTheDocument();
  });

  it("falls back to the adopted text for a part stored without any", async () => {
    render(<HeroBanner title="Test" storedRuleSections={stored("")} />);
    await userEvent.click(screen.getByRole("button", { name: "Open Craft" }));
    expect(screen.getByRole("dialog", { name: "Craft" })).toHaveTextContent(
      PARTS[0].body,
    );
  });

  it("keeps the built-in text when the team's Rule is not stored", async () => {
    render(
      <HeroBanner title="Test" storedRuleSections={Promise.resolve(null)} />,
    );
    await act(async () => {});
    await userEvent.click(
      screen.getByRole("button", { name: `Open ${PARTS[0].title}` }),
    );
    expect(
      screen.getByRole("dialog", { name: PARTS[0].title }),
    ).toHaveTextContent(PARTS[0].body);
  });
});
