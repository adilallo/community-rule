import { startTransition, Suspense, type ComponentProps } from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderToString } from "react-dom/server";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import { renderWithProviders } from "../utils/test-utils";
import LoginForm, {
  LAST_LOGIN_EMAIL_KEY,
} from "../../app/components/modals/Login/LoginForm";
import { MessagesProvider } from "../../app/contexts/MessagesContext";
import messages from "../../messages/en/index";
import draftQuestion from "../../messages/en/components/draftQuestion.json";

const { navMock } = vi.hoisted(() => ({
  navMock: {
    /** Default: marketing route — header modal is the primary entry (not `/login`). */
    pathname: "/",
    searchParams: new URLSearchParams(),
    replace: vi.fn(),
    push: vi.fn(),
    refresh: vi.fn(),
  },
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    replace: navMock.replace,
    push: navMock.push,
    prefetch: vi.fn(),
    refresh: navMock.refresh,
    back: vi.fn(),
    forward: vi.fn(),
  }),
  usePathname: () => navMock.pathname,
  useSearchParams: () => navMock.searchParams,
}));

vi.mock("../../lib/create/loginRequests", () => ({
  requestMagicLink: vi.fn(),
  logout: vi.fn(),
  fetchAuthSession: vi.fn(async () => ({ user: null })),
}));

vi.mock("../../app/(app)/create/utils/transferPendingFlag", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  setTransferPendingFlag: vi.fn(),
}));

const { draftPart } = vi.hoisted(() => ({
  draftPart: { isOffline: false, isRead: false },
}));

vi.mock("../../app/(app)/create/utils/anonymousDraftStorage", async (importOriginal) => {
  const actual =
    await importOriginal<
      typeof import("../../app/(app)/create/utils/anonymousDraftStorage")
    >();
  return {
    ...actual,
    get readAnonymousCreateFlowState() {
      draftPart.isRead = true;
      if (draftPart.isOffline) throw new Error("Failed to load the file");
      return actual.readAnonymousCreateFlowState;
    },
  };
});

import { EMAIL_MAX_LEN } from "../../lib/create/isValidCreateFlowSaveEmail";
import {
  fetchAuthSession,
  logout,
  requestMagicLink,
} from "../../lib/create/loginRequests";
import {
  CREATE_FLOW_ANONYMOUS_KEY,
  resetAnonymousDraftWriteTracking,
} from "../../app/(app)/create/utils/anonymousDraftStorage";
import {
  CREATE_FLOW_TRANSFER_PENDING_KEY,
  setTransferPendingFlag,
} from "../../app/(app)/create/utils/transferPendingFlag";

import {
  ownCopy,
  rememberLastAccount,
  resetDraftAccount,
} from "../../lib/create/draftAccount";

function renderLoginForm(props: ComponentProps<typeof LoginForm> = {}) {
  return renderWithProviders(
    <Suspense fallback={null}>
      <LoginForm {...props} />
    </Suspense>,
  );
}

const WRONG_ACCOUNT = {
  invitedEmail: "a@example.com",
  signedInEmail: "b@example.com",
};

/** The id in the link's return path, which the browser has to remember as well. */
function sentSaveId(): string {
  const nextPath = vi.mocked(requestMagicLink).mock.calls.at(-1)?.[1] ?? "";
  return new URLSearchParams(nextPath.split("?")[1]).get("draftSave") ?? "none";
}

describe("LoginForm", () => {
  beforeEach(() => {
    vi.mocked(requestMagicLink).mockReset();
    vi.mocked(logout).mockReset();
    vi.mocked(logout).mockResolvedValue({ ok: true });
    vi.mocked(fetchAuthSession).mockReset();
    vi.mocked(fetchAuthSession).mockResolvedValue({ user: null });
    vi.mocked(setTransferPendingFlag).mockReset();
    draftPart.isOffline = false;
    draftPart.isRead = false;
    navMock.replace.mockReset();
    navMock.push.mockReset();
    navMock.refresh.mockReset();
    navMock.pathname = "/";
    navMock.searchParams = new URLSearchParams();
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    window.sessionStorage.clear();
  });

  it("renders title, email field, and submit control", () => {
    renderLoginForm();
    expect(
      screen.getByRole("heading", { name: /log in to communityrule/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("textbox", { name: /email address/i }),
    ).toHaveAttribute("maxLength", String(EMAIL_MAX_LEN));
    expect(
      screen.getByRole("button", { name: /send login link/i }),
    ).toBeInTheDocument();
  });

  it.each([
    {
      terms: "true",
      privacy: "true",
      line: "By continuing, you agree to our Terms of service and Privacy policy.",
      links: ["/terms", "/privacy"],
    },
    {
      terms: "true",
      privacy: "",
      line: "By continuing, you agree to our Terms of service.",
      links: ["/terms"],
    },
    {
      terms: "",
      privacy: "true",
      line: "By continuing, you agree to our Privacy policy.",
      links: ["/privacy"],
    },
    { terms: "", privacy: "", line: null, links: [] },
  ])(
    "ends with what is agreed to, terms $terms, privacy $privacy",
    ({ terms, privacy, line, links }) => {
      vi.stubEnv("ENABLE_TERMS", terms);
      vi.stubEnv("ENABLE_PRIVACY_POLICY", privacy);
      renderLoginForm();
      expect(
        screen.queryByText(/By continuing/)?.textContent?.trim() ?? null,
      ).toBe(line);
      expect(
        screen.queryAllByRole("link").map((link) => link.getAttribute("href")),
      ).toEqual(links);
    },
  );

  it("shows validation error when email is invalid", async () => {
    const user = userEvent.setup();
    renderLoginForm();
    await user.type(
      screen.getByRole("textbox", { name: /email address/i }),
      "not-an-email",
    );
    await user.click(
      screen.getByRole("button", { name: /send login link/i }),
    );
    expect(
      await screen.findByText(/that address has no @ in it/i),
    ).toBeInTheDocument();
    expect(requestMagicLink).not.toHaveBeenCalled();
  });

  it("submits trimmed email and shows success state when API succeeds", async () => {
    const user = userEvent.setup();
    vi.mocked(requestMagicLink).mockResolvedValue({ ok: true });
    renderLoginForm();
    await user.type(
      screen.getByRole("textbox", { name: /email address/i }),
      "  Pat@Example.COM  ",
    );
    await user.click(
      screen.getByRole("button", { name: /send login link/i }),
    );
    await waitFor(() => {
      expect(requestMagicLink).toHaveBeenCalledWith(
        "pat@example.com",
        "/profile",
        undefined,
      );
    });
    expect(
      await screen.findByRole("heading", { name: /check your email/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/we sent a login link to pat@example.com/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/the link works once and expires in 60 minutes\./i),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^close$/i })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /^send a new link$/i }),
    ).toBeInTheDocument();
  });

  it("submits a long email without treating length as invalid", async () => {
    const user = userEvent.setup();
    const email =
      "very.long.local-part.for.testing@subdomain.example.communityrule.org";
    vi.mocked(requestMagicLink).mockResolvedValue({ ok: true });
    renderLoginForm();
    await user.type(
      screen.getByRole("textbox", { name: /email address/i }),
      email,
    );
    await user.click(
      screen.getByRole("button", { name: /send login link/i }),
    );
    await waitFor(() => {
      expect(requestMagicLink).toHaveBeenCalledWith(
        email,
        "/profile",
        undefined,
      );
    });
  });

  it("saveProgress variant uses magicLinkNextPath and sets transfer pending on success", async () => {
    const user = userEvent.setup();
    vi.mocked(requestMagicLink).mockResolvedValue({ ok: true });
    renderWithProviders(
      <Suspense fallback={null}>
        <LoginForm
          variant="saveProgress"
          magicLinkNextPath="/create/community-structure?syncDraft=1"
        />
      </Suspense>,
    );
    await user.type(
      screen.getByRole("textbox", { name: /email address/i }),
      "save@example.com",
    );
    await user.click(
      screen.getByRole("button", { name: /send login link/i }),
    );
    await waitFor(() => {
      expect(requestMagicLink).toHaveBeenCalledWith(
        "save@example.com",
        expect.stringMatching(
          /^\/create\/community-structure\?syncDraft=1&draftSave=[\w-]{36}$/,
        ),
        undefined,
      );
    });
    expect(setTransferPendingFlag).toHaveBeenCalledWith(sentSaveId());
  });

  it("saveProgress puts the typed address on the draft it sends, and a failed send leaves none behind", async () => {
    const user = userEvent.setup();
    const stored = {
      title: "Guest draft",
      communitySaveEmail: "old@b.co",
      startCounted: true,
    };
    window.localStorage.setItem(
      "create-flow-anonymous",
      JSON.stringify(stored),
    );
    const onSent = vi.fn();
    vi.mocked(requestMagicLink)
      .mockResolvedValueOnce({ ok: false, error: "mail_failed", status: 502 })
      .mockResolvedValue({ ok: true });
    renderLoginForm({
      variant: "saveProgress",
      magicLinkNextPath: "/create/review?syncDraft=1",
      onSent,
    });
    const send = { name: /send login link/i };
    await user.type(
      screen.getByRole("textbox", { name: /email address/i }),
      "New@b.co",
    );
    await user.click(screen.getByRole("button", send));
    await waitFor(() => expect(requestMagicLink).toHaveBeenCalledTimes(1));
    expect(await screen.findByRole("button", send)).toBeVisible();
    expect(onSent).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", send));
    await waitFor(() =>
      expect(onSent).toHaveBeenCalledWith("new@b.co", {
        ...stored,
        communitySaveEmail: "new@b.co",
      }),
    );
    for (const [address, , draft] of vi.mocked(requestMagicLink).mock.calls) {
      expect(address).toBe("new@b.co");
      expect(draft).toEqual({ ...stored, communitySaveEmail: "new@b.co" });
    }
    expect(
      JSON.parse(window.localStorage.getItem("create-flow-anonymous") ?? "{}"),
    ).toEqual(stored);
  });

  it("sends the answers on the page when the browser did not take them, and leaves the older draft out of it", async () => {
    const user = userEvent.setup();
    window.localStorage.setItem(
      CREATE_FLOW_ANONYMOUS_KEY,
      JSON.stringify({ title: "Oak Street" }),
    );
    vi.mocked(requestMagicLink).mockResolvedValue({ ok: true });
    renderLoginForm({
      variant: "saveProgress",
      magicLinkNextPath: "/create/review?syncDraft=1",
      unstoredDraft: () => ({ title: "Oak Street Garden" }),
    });
    expect(screen.queryByText(/saved in this browser/i)).toBeNull();
    await user.type(
      screen.getByRole("textbox", { name: /email address/i }),
      "ana@example.org",
    );
    await user.click(screen.getByRole("button", { name: /send login link/i }));
    await waitFor(() =>
      expect(requestMagicLink).toHaveBeenCalledWith(
        "ana@example.org",
        expect.any(String),
        { title: "Oak Street Garden", communitySaveEmail: "ana@example.org" },
      ),
    );
    expect(setTransferPendingFlag).not.toHaveBeenCalled();
  });

  it("sends nothing when the draft cannot be read, and the next press sends it", async () => {
    const user = userEvent.setup();
    const stored = { title: "Guest draft" };
    window.localStorage.setItem(
      CREATE_FLOW_ANONYMOUS_KEY,
      JSON.stringify(stored),
    );
    vi.mocked(requestMagicLink).mockResolvedValue({ ok: true });
    renderLoginForm({
      variant: "saveProgress",
      magicLinkNextPath: "/create/review?syncDraft=1",
    });
    const field = screen.getByRole("textbox", { name: /email address/i });
    const send = { name: /send login link/i };
    await user.type(field, "a@b.co");
    draftPart.isOffline = true;
    await user.click(screen.getByRole("button", send));
    expect(await screen.findByText(/check your connection/i)).toBeVisible();
    expect(field).toHaveValue("a@b.co");
    expect(requestMagicLink).not.toHaveBeenCalled();
    expect(setTransferPendingFlag).not.toHaveBeenCalled();

    draftPart.isOffline = false;
    await user.click(screen.getByRole("button", send));
    await waitFor(() =>
      expect(requestMagicLink).toHaveBeenCalledWith(
        "a@b.co",
        expect.stringContaining("syncDraft=1"),
        expect.objectContaining({ ...stored, communitySaveEmail: "a@b.co" }),
      ),
    );
  });

  it("does not read the draft for a login that leaves it here", async () => {
    const user = userEvent.setup();
    draftPart.isOffline = true;
    vi.mocked(requestMagicLink).mockResolvedValue({ ok: true });
    renderLoginForm();
    await user.type(
      screen.getByRole("textbox", { name: /email address/i }),
      "a@b.co",
    );
    await user.click(screen.getByRole("button", { name: /send login link/i }));
    await waitFor(() => expect(requestMagicLink).toHaveBeenCalledTimes(1));
    expect(draftPart.isRead).toBe(false);
  });

  it.each([
    ["keepRule", "Log in to keep this Rule on your profile"],
    ["share", "Log in to share this Rule"],
  ] as const)("%s variant attaches no create-flow draft", async (variant, title) => {
    const user = userEvent.setup();
    window.localStorage.setItem(
      "create-flow-anonymous",
      JSON.stringify({ title: "Guest draft" }),
    );
    vi.mocked(requestMagicLink).mockResolvedValue({ ok: true });
    renderWithProviders(
      <Suspense fallback={null}>
        <LoginForm
          variant={variant}
          magicLinkNextPath="/create/completed"
        />
      </Suspense>,
    );
    expect(screen.getByRole("heading", { name: title })).toBeInTheDocument();
    await user.type(
      screen.getByRole("textbox", { name: /email address/i }),
      "guest@example.com",
    );
    await user.click(
      screen.getByRole("button", { name: /send login link/i }),
    );
    await waitFor(() => {
      expect(requestMagicLink).toHaveBeenCalledWith(
        "guest@example.com",
        "/create/completed",
        undefined,
      );
    });
    expect(setTransferPendingFlag).not.toHaveBeenCalled();
    window.localStorage.removeItem("create-flow-anonymous");
  });

  it("invite variant attaches a create-flow draft", async () => {
    const user = userEvent.setup();
    window.localStorage.setItem(
      "create-flow-anonymous",
      JSON.stringify({ title: "Guest draft" }),
    );
    vi.mocked(requestMagicLink).mockResolvedValue({ ok: true });
    renderWithProviders(
      <Suspense fallback={null}>
        <LoginForm
          variant="invite"
          magicLinkNextPath="/create/confirm-stakeholders?syncDraft=1"
        />
      </Suspense>,
    );
    expect(
      screen.getByRole("heading", {
        name: /log in to invite your members/i,
      }),
    ).toBeInTheDocument();
    await user.type(
      screen.getByRole("textbox", { name: /email address/i }),
      "guest@example.com",
    );
    await user.click(
      screen.getByRole("button", { name: /send login link/i }),
    );
    await waitFor(() => {
      expect(requestMagicLink).toHaveBeenCalledWith(
        "guest@example.com",
        expect.stringMatching(
          /^\/create\/confirm-stakeholders\?syncDraft=1&draftSave=[\w-]{36}$/,
        ),
        expect.objectContaining({ title: "Guest draft" }),
      );
    });
    expect(setTransferPendingFlag).toHaveBeenCalledWith(sentSaveId());
    window.localStorage.removeItem("create-flow-anonymous");
  });

  it("keeps an account's draft out of a link to another address", async () => {
    const user = userEvent.setup();
    const ana = { id: "account-ana", email: "ana@example.org" };
    rememberLastAccount(ana);
    window.localStorage.setItem(
      CREATE_FLOW_ANONYMOUS_KEY + ownCopy(ana.id),
      JSON.stringify({ title: "Garden" }),
    );
    const onSent = vi.fn();
    vi.mocked(requestMagicLink).mockResolvedValue({ ok: true });
    renderLoginForm({
      variant: "invite",
      magicLinkNextPath: "/create/confirm-stakeholders?syncDraft=1",
      onSent,
    });
    await user.type(
      screen.getByRole("textbox", { name: /email address/i }),
      "ben@example.org",
    );
    await user.click(screen.getByRole("button", { name: /send login link/i }));
    await waitFor(() =>
      expect(onSent).toHaveBeenCalledWith("ben@example.org", undefined),
    );
    expect(setTransferPendingFlag).not.toHaveBeenCalled();
  });

  it("keepRule continue without saving calls onDismiss", async () => {
    const user = userEvent.setup();
    const onDismiss = vi.fn();
    renderWithProviders(
      <Suspense fallback={null}>
        <LoginForm
          variant="keepRule"
          magicLinkNextPath="/create/completed"
          onDismiss={onDismiss}
        />
      </Suspense>,
    );
    await user.click(
      screen.getByRole("button", { name: /continue without saving/i }),
    );
    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(requestMagicLink).not.toHaveBeenCalled();
  });

  it("saveProgress offers to leave without an email only when there is somewhere to go", async () => {
    const onDismiss = vi.fn();
    const onSent = vi.fn();
    const leave = { name: messages.pages.login.leaveWithoutEmail };
    const { rerender } = renderLoginForm({ variant: "saveProgress" });
    expect(screen.queryByRole("button", leave)).not.toBeInTheDocument();
    rerender(
      <Suspense fallback={null}>
        <LoginForm
          variant="saveProgress"
          onDismiss={onDismiss}
          onSent={onSent}
        />
      </Suspense>,
    );
    // One for phones and one for wider screens; the page shows one at a time.
    const user = userEvent.setup();
    const [line, button, ...rest] = screen.getAllByRole("button", leave);
    expect(rest).toHaveLength(0);
    await user.click(line);
    expect(onDismiss).toHaveBeenCalledTimes(1);
    await user.click(button);
    expect(onDismiss).toHaveBeenCalledTimes(2);
    expect(onSent).not.toHaveBeenCalled();
  });

  it("default variant has no continue without saving action", () => {
    renderLoginForm();
    expect(
      screen.queryByRole("button", { name: /continue without saving/i }),
    ).not.toBeInTheDocument();
  });

  it("passes safe next path when next query param is set", async () => {
    const user = userEvent.setup();
    navMock.searchParams = new URLSearchParams("next=/learn");
    vi.mocked(requestMagicLink).mockResolvedValue({ ok: true });
    renderLoginForm();
    await user.type(
      screen.getByRole("textbox", { name: /email address/i }),
      "a@b.co",
    );
    await user.click(
      screen.getByRole("button", { name: /send login link/i }),
    );
    await waitFor(() => {
      expect(requestMagicLink).toHaveBeenCalledWith(
        "a@b.co",
        "/learn",
        undefined,
      );
    });
  });

  it("ties a failed send to the field, without the server's own words", async () => {
    const user = userEvent.setup();
    vi.mocked(requestMagicLink).mockResolvedValue({
      ok: false,
      error: "Server says no",
      status: 502,
    });
    renderLoginForm();
    await user.type(
      screen.getByRole("textbox", { name: /email address/i }),
      "ok@example.com",
    );
    await user.click(
      screen.getByRole("button", { name: /send login link/i }),
    );
    const words = "We could not send that. Try again in a moment.";
    expect(await screen.findByText(words)).toBeInTheDocument();
    expect(screen.queryByText("Server says no")).not.toBeInTheDocument();
    const field = screen.getByRole("textbox", { name: /email address/i });
    expect(field).toHaveAccessibleDescription(words);
    expect(field).toBeInvalid();

    await user.type(field, "x");
    expect(screen.queryByText(words)).not.toBeInTheDocument();
  });

  it("asks for another address when the server refuses this one", async () => {
    const user = userEvent.setup();
    vi.mocked(requestMagicLink).mockResolvedValue({
      ok: false,
      error: "Valid email required",
      status: 400,
      isRefusedAddress: true,
    });
    renderLoginForm();
    const field = screen.getByRole("textbox", { name: /email address/i });
    await user.type(field, "zoë@example.org");
    await user.click(screen.getByRole("button", { name: /send login link/i }));
    await waitFor(() =>
      expect(field).toHaveAccessibleDescription(
        "Enter an email address like name@example.org.",
      ),
    );
    expect(field).toBeInvalid();
  });

  it("shows rate limit message when retryAfterMs is present", async () => {
    const user = userEvent.setup();
    vi.mocked(requestMagicLink).mockResolvedValue({
      ok: false,
      error: "Too many",
      retryAfterMs: 3500,
    });
    renderLoginForm();
    await user.type(
      screen.getByRole("textbox", { name: /email address/i }),
      "ok@example.com",
    );
    await user.click(
      screen.getByRole("button", { name: /send login link/i }),
    );
    expect(
      await screen.findByText(/try again in 4 seconds/i),
    ).toBeInTheDocument();
  });

  it("offers Profile and Create rule when a spent link is opened while logged in", async () => {
    vi.mocked(fetchAuthSession).mockResolvedValue({
      user: { id: "u1", email: "maya@example.org" },
    });
    navMock.searchParams = new URLSearchParams("error=invalid_link");
    renderLoginForm();
    expect(
      await screen.findByRole("heading", { name: /you are already logged in/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Go to Profile" }),
    ).toHaveAttribute("href", "/profile");
    expect(
      screen.getByRole("link", { name: "Create rule" }),
    ).toHaveAttribute("href", "/create");
    expect(
      screen.queryByRole("textbox", { name: /email address/i }),
    ).not.toBeInTheDocument();
  });

  it("shows URL-driven error for expired_link", () => {
    navMock.searchParams = new URLSearchParams("error=expired_link");
    renderLoginForm();
    expect(
      screen.getByRole("heading", { name: /that link has expired/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/expired or was already used/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /send a new link/i }),
    ).toBeInTheDocument();
  });

  it("clears the transfer flag on an expired link and keeps the browser draft", () => {
    window.localStorage.setItem(
      CREATE_FLOW_ANONYMOUS_KEY,
      JSON.stringify({ title: "Garden coop" }),
    );
    window.localStorage.setItem(CREATE_FLOW_TRANSFER_PENDING_KEY, "1");
    navMock.searchParams = new URLSearchParams("error=expired_link");
    renderLoginForm();
    expect(window.localStorage.getItem(CREATE_FLOW_TRANSFER_PENDING_KEY)).toBeNull();
    expect(window.localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY)).toContain(
      "Garden coop",
    );
  });

  it("clears the transfer flag on an already-used link and keeps the browser draft", () => {
    window.localStorage.setItem(
      CREATE_FLOW_ANONYMOUS_KEY,
      JSON.stringify({ title: "Garden coop" }),
    );
    window.localStorage.setItem(CREATE_FLOW_TRANSFER_PENDING_KEY, "1");
    navMock.searchParams = new URLSearchParams("error=invalid_link");
    renderLoginForm();
    expect(window.localStorage.getItem(CREATE_FLOW_TRANSFER_PENDING_KEY)).toBeNull();
    expect(window.localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY)).toContain(
      "Garden coop",
    );
  });

  it("offers log out and continue when the invitation is for another email", async () => {
    const user = userEvent.setup();
    navMock.searchParams = new URLSearchParams({
      error: "stakeholder_wrong_account",
      next: "/invite/confirm?token=abcdefghijkl",
    });
    renderLoginForm({ wrongAccount: WRONG_ACCOUNT });
    expect(
      screen.getByRole("heading", {
        name: /this invitation is for another email/i,
      }),
    ).toBeInTheDocument();
    expect(screen.getByText(/sent to a@example.com/i)).toBeInTheDocument();
    expect(screen.getByText(/logged in as b@example.com/i)).toBeInTheDocument();
    expect(
      screen.queryByRole("textbox", { name: /email address/i }),
    ).not.toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: /log out and continue/i }),
    );
    await waitFor(() => {
      expect(logout).toHaveBeenCalledTimes(1);
    });
    expect(navMock.push).toHaveBeenCalledWith(
      "/invite/confirm?token=abcdefghijkl",
    );
    expect(navMock.refresh).toHaveBeenCalled();
    expect(
      screen.getByRole("button", { name: /log out and continue/i }),
    ).toBeEnabled();
  });

  it("says Opening after a log out until the page is there", async () => {
    let arrive = () => {};
    navMock.push.mockImplementation(() =>
      startTransition(() => new Promise<void>((resolve) => (arrive = resolve))),
    );
    navMock.searchParams = new URLSearchParams({
      error: "stakeholder_wrong_account",
      next: "/invite/confirm?token=abcdefghijkl",
    });
    renderLoginForm({ wrongAccount: WRONG_ACCOUNT });
    await userEvent.click(
      screen.getByRole("button", { name: /log out and continue/i }),
    );
    const opening = await screen.findByRole("button", { name: "Opening" });
    expect(opening).toHaveAttribute("aria-busy", "true");
    expect(opening).toHaveFocus();
    await userEvent.click(opening);
    expect(logout).toHaveBeenCalledTimes(1);

    await act(async () => arrive());
    expect(
      screen.getByRole("button", { name: /log out and continue/i }),
    ).not.toHaveAttribute("aria-busy");
  });

  it("does not name anyone from the address", () => {
    navMock.searchParams = new URLSearchParams({
      error: "stakeholder_wrong_account",
      invited: "a@example.com",
      signedIn: "b@example.com",
      next: "/invite/confirm?token=abcdefghijkl",
    });
    renderLoginForm();
    expect(screen.getByText(/open the invite link again/i)).toBeInTheDocument();
    expect(screen.queryByText(/@example\.com/)).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /log out and continue/i }),
    ).toBeEnabled();
  });

  it("stays signed in when log out fails", async () => {
    const user = userEvent.setup();
    vi.mocked(logout).mockResolvedValue({ ok: false });
    navMock.searchParams = new URLSearchParams({
      error: "stakeholder_wrong_account",
      next: "/invite/confirm?token=abcdefghijkl",
    });
    renderLoginForm({ wrongAccount: WRONG_ACCOUNT });
    await user.click(
      screen.getByRole("button", { name: /log out and continue/i }),
    );
    expect(
      await screen.findByText("Something went wrong. Try again."),
    ).toBeInTheDocument();
    expect(navMock.push).not.toHaveBeenCalled();
    expect(
      screen.getByRole("button", { name: /log out and continue/i }),
    ).toBeEnabled();
  });

  describe("with answers that are only in this browser", () => {
    const ANA = { id: "account-ana", email: "b@example.com" };
    const question = draftQuestion.logOut;
    const draftsHere = () =>
      Object.keys(localStorage)
        .filter((name) => name.startsWith(CREATE_FLOW_ANONYMOUS_KEY))
        .map((name) => localStorage.getItem(name) ?? "")
        .filter((value) => value.startsWith("{"))
        .map((value) => JSON.parse(value).title);
    const answerSave = (status: number, body: object) =>
      vi.stubGlobal(
        "fetch",
        vi.fn(async (input: string) =>
          input === "/api/auth/guest-claims"
            ? Response.json({ rules: [] })
            : new Response(JSON.stringify(body), { status }),
        ),
      );

    beforeEach(() => {
      resetDraftAccount();
      resetAnonymousDraftWriteTracking();
      rememberLastAccount(ANA);
      localStorage.setItem(
        `${CREATE_FLOW_ANONYMOUS_KEY}${ownCopy(ANA.id)}`,
        '{"title":"River Choir"}',
      );
      vi.mocked(fetchAuthSession).mockResolvedValue({ user: ANA });
      navMock.searchParams = new URLSearchParams({
        error: "stakeholder_wrong_account",
        next: "/invite/confirm?token=abcdefghijkl",
      });
    });
    afterEach(() => {
      vi.unstubAllGlobals();
      resetDraftAccount();
      resetAnonymousDraftWriteTracking();
    });

    it("saves them to the account before it logs out", async () => {
      answerSave(200, { draft: { updatedAt: "2026-12-02T10:00:00.000Z" } });
      renderLoginForm({ wrongAccount: WRONG_ACCOUNT });
      await userEvent.click(
        screen.getByRole("button", { name: /log out and continue/i }),
      );
      await waitFor(() => expect(navMock.push).toHaveBeenCalled());
      const [path, init] = vi.mocked(fetch).mock.calls[0]!;
      expect(`${init?.method} ${path}`).toBe("PUT /api/drafts/me");
      expect(String(init?.body)).toContain("River Choir");
      expect(vi.mocked(fetch).mock.invocationCallOrder[0]).toBeLessThan(
        vi.mocked(logout).mock.invocationCallOrder[0]!,
      );
      expect(draftsHere()).toEqual([]);
    });

    it.each([
      { what: "a draft", draft: { title: "River Choir" }, rule: 500 },
      {
        what: "changes to a Rule that was deleted",
        draft: { title: "River Choir", editingPublishedRuleId: "rule-1" },
        rule: 404,
      },
      {
        what: "changes to a Rule that cannot be read",
        draft: { title: "River Choir", editingPublishedRuleId: "rule-1" },
        rule: 500,
      },
    ])("asks first when $what could not be saved", async ({ draft, rule }) => {
      localStorage.setItem(
        `${CREATE_FLOW_ANONYMOUS_KEY}${ownCopy(ANA.id)}`,
        JSON.stringify(draft),
      );
      vi.stubGlobal(
        "fetch",
        vi.fn(async (input: string) => {
          if (input === "/api/auth/guest-claims")
            return Response.json({ rules: [] });
          return input === "/api/rules/rule-1"
            ? Response.json({ error: { code: "not_found" } }, { status: rule })
            : Response.json({}, { status: 500 });
        }),
      );
      const user = userEvent.setup();
      renderLoginForm({ wrongAccount: WRONG_ACCOUNT });
      const logOutHere = () =>
        screen.getByRole("button", { name: /log out and continue/i });
      await user.click(logOutHere());

      expect(
        await screen.findByRole("heading", { name: question.title }),
      ).toBeInTheDocument();
      expect(screen.getByText(question.description)).toBeInTheDocument();
      const keep = screen.getByRole("button", { name: question.keep });
      expect(keep).toHaveFocus();
      await user.click(keep);
      await waitFor(() => expect(logOutHere()).toHaveFocus());
      expect(logout).not.toHaveBeenCalled();
      expect(draftsHere()).toEqual(["River Choir"]);

      await user.click(logOutHere());
      await user.click(
        await screen.findByRole("button", { name: question.proceed }),
      );
      await waitFor(() => expect(navMock.push).toHaveBeenCalled());
      expect(logout).toHaveBeenCalledTimes(1);
      expect(draftsHere()).toEqual([]);
    });
  });

  it("stays signed in when log out cannot reach the server", async () => {
    const user = userEvent.setup();
    vi.mocked(logout).mockRejectedValue(new Error("offline"));
    navMock.searchParams = new URLSearchParams({
      error: "stakeholder_wrong_account",
      next: "/invite/confirm?token=abcdefghijkl",
    });
    renderLoginForm({ wrongAccount: WRONG_ACCOUNT });
    await user.click(
      screen.getByRole("button", { name: /log out and continue/i }),
    );
    expect(
      await screen.findByText(
        "Something went wrong. Check your connection and try again.",
      ),
    ).toBeInTheDocument();
    expect(navMock.push).not.toHaveBeenCalled();
  });

  it("shows URL-driven error for invalid_link", () => {
    navMock.searchParams = new URLSearchParams("error=invalid_link");
    renderLoginForm();
    expect(
      screen.getByRole("heading", { name: /that link has expired/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /send a new link/i }),
    ).toBeInTheDocument();
  });

  it("calls router.replace to clear error query when user types (full-page /login)", async () => {
    const user = userEvent.setup();
    navMock.pathname = "/login";
    navMock.searchParams = new URLSearchParams("error=expired_link");
    renderLoginForm();
    await user.type(
      screen.getByRole("textbox", { name: /email address/i }),
      "x",
    );
    expect(navMock.replace).toHaveBeenCalledWith("/login", { scroll: false });
  });

  it("clears error query using current pathname when not on /login", async () => {
    const user = userEvent.setup();
    navMock.pathname = "/learn";
    navMock.searchParams = new URLSearchParams("error=expired_link");
    renderLoginForm();
    await user.type(
      screen.getByRole("textbox", { name: /email address/i }),
      "x",
    );
    expect(navMock.replace).toHaveBeenCalledWith("/learn", { scroll: false });
  });

  it("shows network error when request throws", async () => {
    const user = userEvent.setup();
    vi.mocked(requestMagicLink).mockRejectedValue(new Error("network"));
    renderLoginForm();
    await user.type(
      screen.getByRole("textbox", { name: /email address/i }),
      "ok@example.com",
    );
    await user.click(
      screen.getByRole("button", { name: /send login link/i }),
    );
    expect(
      await screen.findByText(/check your connection/i),
    ).toBeInTheDocument();
  });

  it("offers another link a minute after the last one, and not before", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    vi.mocked(requestMagicLink).mockResolvedValue({ ok: true });
    renderLoginForm();
    await user.type(
      screen.getByRole("textbox", { name: /email address/i }),
      "pat@example.com",
    );
    await user.click(
      screen.getByRole("button", { name: /send login link/i }),
    );
    const again = await screen.findByRole("button", {
      name: /^send a new link$/i,
    });
    expect(again).toHaveAttribute("aria-disabled", "true");
    await user.click(again);
    act(() => vi.advanceTimersByTime(50_000));
    await user.click(again);
    expect(requestMagicLink).toHaveBeenCalledTimes(1);

    act(() => vi.advanceTimersByTime(10_000));
    expect(again).toHaveAttribute("aria-disabled", "false");
    await user.click(again);
    await waitFor(() => {
      expect(requestMagicLink).toHaveBeenCalledTimes(2);
    });
    await waitFor(() =>
      expect(again).toHaveAttribute("aria-disabled", "true"),
    );
    expect(again).toHaveFocus();
  });

  it("shows the email field again when Resend fails", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    vi.mocked(requestMagicLink)
      .mockResolvedValueOnce({ ok: true })
      .mockRejectedValueOnce(new Error("network"));
    renderLoginForm();
    await user.type(
      screen.getByRole("textbox", { name: /email address/i }),
      "pat@example.com",
    );
    await user.click(
      screen.getByRole("button", { name: /send login link/i }),
    );
    const again = await screen.findByRole("button", {
      name: /^send a new link$/i,
    });
    act(() => vi.advanceTimersByTime(60_000));
    await user.click(again);

    expect(
      await screen.findByRole("textbox", { name: /email address/i }),
    ).toHaveValue("pat@example.com");
    expect(
      screen.getByText(/check your connection/i),
    ).toBeInTheDocument();
  });

  it("uses a unique heading id and prefills the last emailed address", async () => {
    const user = userEvent.setup();
    vi.mocked(requestMagicLink).mockResolvedValue({ ok: true });
    const { unmount } = renderLoginForm();
    const heading = screen.getByRole("heading", {
      name: /log in to communityrule/i,
    });
    expect(heading.id).toBeTruthy();
    expect(heading.id).not.toBe("login-modal-heading");
    expect(heading.id).not.toBe("main-content");

    await user.type(
      screen.getByRole("textbox", { name: /email address/i }),
      "saved@example.com",
    );
    await user.click(
      screen.getByRole("button", { name: /send login link/i }),
    );
    expect(
      await screen.findByRole("heading", { name: /check your email/i }),
    ).toHaveAttribute("id", heading.id);
    unmount();

    renderLoginForm();
    expect(screen.getByRole("textbox", { name: /email address/i })).toHaveValue(
      "saved@example.com",
    );
  });

  describe("drawn by the server first", () => {
    /** `typed` lands in the box while the page has no script yet. */
    function hydrateLoginForm({ typed = "", stored = "" }) {
      const form = (
        <MessagesProvider messages={messages}>
          <Suspense fallback={null}>
            <LoginForm />
          </Suspense>
        </MessagesProvider>
      );
      const container = document.body.appendChild(
        document.createElement("div"),
      );
      container.innerHTML = renderToString(form);
      const box = container.querySelector("input")!;
      if (typed) box.value = typed;
      if (stored) window.sessionStorage.setItem(LAST_LOGIN_EMAIL_KEY, stored);
      render(form, { container, hydrate: true });
      expect(container.querySelector("input")).toBe(box);
      return box;
    }

    it.each([
      { when: "nothing stored", stored: "" },
      { when: "another address stored", stored: "stored@example.com" },
    ])(
      "sends an address typed before the page was ready, $when",
      async ({ stored }) => {
        vi.mocked(requestMagicLink).mockResolvedValue({ ok: true });
        const box = hydrateLoginForm({ typed: "early@example.com", stored });
        expect(box).toHaveValue("early@example.com");

        await userEvent.click(
          screen.getByRole("button", { name: /send login link/i }),
        );
        expect(requestMagicLink).toHaveBeenCalledTimes(1);
        expect(vi.mocked(requestMagicLink).mock.calls[0][0]).toBe(
          "early@example.com",
        );
      },
    );

    it("fills in the stored address after an expired link", async () => {
      navMock.searchParams = new URLSearchParams("error=expired_link");
      vi.mocked(requestMagicLink).mockResolvedValue({ ok: true });
      const box = hydrateLoginForm({ stored: "stored@example.com" });
      expect(box).toHaveValue("stored@example.com");

      await userEvent.click(
        screen.getByRole("button", { name: /send a new link/i }),
      );
      expect(vi.mocked(requestMagicLink).mock.calls[0][0]).toBe(
        "stored@example.com",
      );
    });
  });
});
