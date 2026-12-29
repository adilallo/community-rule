import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import CreateFlowLayoutClient from "../../app/(app)/create/CreateFlowLayoutClient";
import { CompletedScreen } from "../../app/(app)/create/screens/completed/CompletedScreen";
import { fetchGuestRuleShare, patchGuestRuleShare } from "../../lib/create/api";
import { writeLastPublishedRule } from "../../lib/create/lastPublishedRule";
import type { RuleShareSettings } from "../../lib/ruleShareTypes";
import {
  act,
  cleanup,
  renderWithProviders as render,
  screen,
  waitFor,
} from "../utils/test-utils";

const signedIn = vi.hoisted(() => ({ email: null as string | null }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
  }),
  usePathname: () => "/create/completed",
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("../../lib/create/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../lib/create/api")>();
  return {
    ...actual,
    fetchAuthSession: vi.fn(async () => ({
      user: signedIn.email ? { id: "u1", email: signedIn.email } : null,
    })),
  };
});

const INVITED = "The people you invite can read it.";
const ANYONE = "Anyone with the link can read it.";

const rule = {
  id: "rule-1",
  title: "Juniper Street Food Share",
  document: {
    sections: [
      {
        categoryName: "Values",
        entries: [{ title: "Solidarity", body: "We share what we have." }],
      },
    ],
  },
};

const share = (isLinkOn: boolean): RuleShareSettings => ({
  visibility: isLinkOn ? "shared_by_link" : "private",
  shareSlug: isLinkOn ? "k7f2-9qxm" : null,
  shareUrl: isLinkOn
    ? "https://communityrule.info/r/k7f2-9qxm"
    : "https://communityrule.info/rules/rule-1",
  shareUrlDisplay: isLinkOn ? "communityrule.info/r/k7f2-9qxm" : null,
  title: rule.title,
  ownerEmail: "maya@example.org",
  ownerInitials: "MA",
  readers: [],
  copyEnabled: true,
});

/** What the server holds, and whether it takes a change. */
const server = { isLinkOn: false, status: 200 };

const answer = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

const line = (name: string) => screen.findByRole("button", { name });

function openPage() {
  render(
    <CreateFlowLayoutClient>
      <CompletedScreen />
    </CreateFlowLayoutClient>,
  );
}

/** Logged in, one more press comes before each: the box to check, or a question. */
async function turnOn(user: ReturnType<typeof userEvent.setup>) {
  if (signedIn.email) {
    await user.click(
      await screen.findByRole("button", { name: "Share by link" }),
    );
  }
  await user.click(await screen.findByRole("checkbox"));
  await user.click(screen.getByRole("button", { name: "Turn on link" }));
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  signedIn.email = null;
  Object.assign(server, { isLinkOn: false, status: 200 });
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
    if (!String(input).endsWith("/api/rules/rule-1/share")) {
      return answer({}, 404);
    }
    if (init?.method === "PATCH") {
      if (server.status !== 200) return answer({}, server.status);
      const { visibility } = JSON.parse(String(init.body)) as {
        visibility: string;
      };
      server.isLinkOn = visibility === "shared_by_link";
    }
    return answer({ share: share(server.isLinkOn) });
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe.each([
  { who: "the maker, logged in", email: "maya@example.org" },
  { who: "a guest in the browser that finished the Rule", email: null },
])("who can read the Rule, for $who", ({ email }) => {
  beforeEach(() => {
    signedIn.email = email;
    writeLastPublishedRule({ ...rule, ownerEmail: email });
  });

  it("opens Share, follows the link on and off, and has focus back", async () => {
    const user = userEvent.setup();
    openPage();
    const opener = await line(INVITED);
    opener.focus();
    await user.keyboard("{Enter}");
    await turnOn(user);
    await waitFor(() => expect(opener).toHaveTextContent(ANYONE));

    const turnOff = { name: "Turn off link" };
    await user.click(await screen.findByRole("button", turnOff));
    if (email) await user.click(screen.getByRole("button", turnOff));
    await waitFor(() => expect(opener).toHaveTextContent(INVITED));

    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(opener).toHaveFocus());

    await user.keyboard(" ");
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
  });

  it("stays as it was when the server does not take the change", async () => {
    const user = userEvent.setup();
    openPage();
    const opener = await line(INVITED);
    await user.click(opener);
    server.status = 503;
    await turnOn(user);
    await screen.findByRole("alert");
    expect(opener).toHaveTextContent(INVITED);
  });

  it("says it of a link that was on already", async () => {
    server.isLinkOn = true;
    openPage();
    expect(await line(ANYONE)).toBeInTheDocument();
    expect(screen.queryByText(INVITED)).toBeNull();
  });
});

describe("who can read the Rule", () => {
  it("says nothing until the server has", async () => {
    vi.mocked(globalThis.fetch).mockImplementation(async () => answer({}, 401));
    writeLastPublishedRule(rule);
    openPage();
    await waitFor(() =>
      expect(globalThis.fetch).toHaveBeenCalledWith(
        "/api/rules/rule-1/share",
        expect.anything(),
      ),
    );
    await act(async () => {});
    expect(screen.queryByText(INVITED)).toBeNull();
    expect(screen.queryByText(ANYONE)).toBeNull();
  });

  it("does not ask about a fresh copy, which shows no such line", async () => {
    writeLastPublishedRule({ ...rule, copiedFromTitle: "Another community" });
    openPage();
    await screen.findByRole("heading", { level: 1, name: rule.title });
    await act(async () => {});
    expect(globalThis.fetch).not.toHaveBeenCalledWith(
      "/api/rules/rule-1/share",
      expect.anything(),
    );
  });

  it("does not go back to a load that a change overtook", async () => {
    writeLastPublishedRule(rule);
    openPage();
    const opener = await line(INVITED);
    let finishLoad = (_response: Response) => {};
    vi.mocked(globalThis.fetch).mockImplementationOnce(
      () => new Promise((resolve) => (finishLoad = resolve)),
    );
    const slowLoad = fetchGuestRuleShare("rule-1");
    await act(async () => {
      await patchGuestRuleShare("rule-1", "shared_by_link", true);
    });
    expect(opener).toHaveTextContent(ANYONE);
    await act(async () => {
      finishLoad(answer({ share: share(false) }));
      await slowLoad;
    });
    expect(opener).toHaveTextContent(ANYONE);
  });

  it("shows its own answer when another Rule changed while it loaded", async () => {
    let finishLoad = (_response: Response) => {};
    vi.mocked(globalThis.fetch).mockImplementationOnce(
      () => new Promise((resolve) => (finishLoad = resolve)),
    );
    writeLastPublishedRule(rule);
    openPage();
    await waitFor(() =>
      expect(globalThis.fetch).toHaveBeenCalledWith(
        "/api/rules/rule-1/share",
        expect.anything(),
      ),
    );
    vi.mocked(globalThis.fetch).mockImplementationOnce(async () =>
      answer({ share: share(true) }),
    );
    await act(async () => {
      await patchGuestRuleShare("rule-2", "shared_by_link", true);
    });
    expect(screen.queryByText(ANYONE)).toBeNull();
    await act(async () => finishLoad(answer({ share: share(false) })));
    expect(await line(INVITED)).toBeInTheDocument();
  });

  it("does not take another Rule's answer for its own", async () => {
    writeLastPublishedRule(rule);
    openPage();
    const opener = await line(INVITED);
    vi.mocked(globalThis.fetch).mockImplementationOnce(async () =>
      answer({ share: share(true) }),
    );
    await act(async () => {
      await patchGuestRuleShare("rule-2", "shared_by_link", true);
    });
    expect(opener).toHaveTextContent(INVITED);
  });
});
