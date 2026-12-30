import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import CreateFlowLayoutClient from "../../app/(app)/create/CreateFlowLayoutClient";
import { CreateFlowTextFieldScreen } from "../../app/(app)/create/screens/text/CreateFlowTextFieldScreen";
import { useAuthModal } from "../../app/contexts/AuthModalContext";
import {
  DRAFT_KEY,
  ownCopy,
  rememberLastAccount,
} from "../../lib/create/draftAccount";
import messages from "../../messages/en/index";
import { act, renderWithProviders, screen, within } from "../utils/test-utils";

const nav = vi.hoisted(() => ({
  path: "/create/community-save",
  onChange: () => {},
}));
vi.mock("next/navigation", async () => {
  const { useSyncExternalStore } = await import("react");
  const router = {
    push: (href: string) => {
      nav.path = href.split("?")[0]!;
      nav.onChange();
    },
    replace: vi.fn(),
    refresh: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
  };
  const subscribe = (onChange: () => void) => {
    const others = nav.onChange;
    nav.onChange = () => {
      others();
      onChange();
    };
    return () => {};
  };
  return {
    useRouter: () => router,
    usePathname: () =>
      useSyncExternalStore(
        subscribe,
        () => nav.path,
        () => nav.path,
      ),
    useSearchParams: () => new URLSearchParams(),
  };
});

const login = messages.pages.login;
const save = messages.create.community.communitySave;
const AGAIN = save.message.offerLink;
let sendStatus: number;
let refusal: { retryAfterMs: number; limit?: "network" };

function OpenLogin() {
  const { openLogin } = useAuthModal();
  return (
    <button type="button" onClick={() => openLogin()}>
      open login
    </button>
  );
}

afterEach(() => {
  vi.useRealTimers();
});

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  nav.path = "/create/community-save";
  nav.onChange = () => {};
  sendStatus = 200;
  refusal = { retryAfterMs: 45_000 };
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string) =>
      input.includes("magic-link")
        ? new Response(
            JSON.stringify(
              sendStatus === 200
                ? { ok: true }
                : sendStatus === 429
                  ? {
                      error: { code: "rate_limited", message: "Too many requests" },
                      details: refusal,
                    }
                  : { error: { code: "internal_error", message: "ECONNREFUSED" } },
            ),
            { status: sendStatus },
          )
        : new Response('{"user":null}', { status: 200 }),
    ),
  );
});

async function submitAddress(
  address: string,
  user = userEvent.setup(),
) {
  renderWithProviders(
    <>
      <OpenLogin />
      <CreateFlowLayoutClient>
        <CreateFlowTextFieldScreen
          messageNamespace="create.community.communitySave"
          stateField="communitySaveEmail"
          maxLength={254}
          inputType="email"
          showCharacterCount={false}
        />
      </CreateFlowLayoutClient>
    </>,
  );
  await user.type(
    await screen.findByRole("textbox", { name: save.inputLabel }),
    address,
  );
  await user.click(screen.getByRole("button", { name: "Send the link" }));
  return user;
}

/** Runs the half minute the link waits for without waiting for it. */
async function submitAddressOnTestClock(address: string) {
  vi.useFakeTimers({
    shouldAdvanceTime: true,
    toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval"],
  });
  return submitAddress(
    address,
    userEvent.setup({ advanceTimers: vi.advanceTimersByTime }),
  );
}

const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

async function expectLoginStartsWith(
  user: ReturnType<typeof userEvent.setup>,
  address: string,
) {
  await user.click(screen.getByRole("button", { name: "open login" }));
  const dialog = await screen.findByRole("dialog", { name: login.title });
  const field = within(dialog).getByRole("textbox", { name: login.emailLabel });
  expect(field).toHaveValue(address);
  await user.clear(field);
  await user.type(field, "other@example.org");
  expect(field).toHaveValue("other@example.org");
}

describe("the address from Save your progress", () => {
  it("starts the Log in dialog after the link is sent, and can be edited", async () => {
    const user = await submitAddress("ana@example.org");
    await screen.findByText(save.message.checkTitle);
    await expectLoginStartsWith(user, "ana@example.org");
  });

  it.each([
    { who: "a guest", user: null, sends: 1 },
    { who: "someone signed in", user: { id: "u1", email: "ana@example.org" }, sends: 0 },
  ])("sends $sends for $who who presses before the session answers", async ({ user, sends }) => {
    let answer = () => {};
    const respond = vi.mocked(fetch).getMockImplementation()!;
    vi.mocked(fetch).mockImplementation(async (input, init) => {
      if (!String(input).includes("session")) return respond(input, init);
      await new Promise<void>((resolve) => (answer = resolve));
      return Response.json({ user });
    });
    const sent = () =>
      vi.mocked(fetch).mock.calls.filter(([url]) =>
        String(url).includes("magic-link"),
      );
    await submitAddress("ana@example.org");
    expect(sent()).toHaveLength(0);
    await act(async () => answer());
    await act(async () => {});
    expect(sent()).toHaveLength(sends);
  });

  it("starts the Log in dialog after the send fails", async () => {
    sendStatus = 500;
    const user = await submitAddress("ana@example.org");
    await screen.findByText(save.sendError);
    expect(screen.queryByText(/ECONNREFUSED/)).not.toBeInTheDocument();
    await expectLoginStartsWith(user, "ana@example.org");
  });

  it("announces the sent toast once", async () => {
    await submitAddress("ana@example.org");
    const toast = await screen.findByText(save.message.checkTitle);
    let regions = 0;
    for (let node = toast.parentElement; node; node = node.parentElement) {
      if (
        node.matches('[role="alert"], [role="status"], [aria-live="polite"], [aria-live="assertive"]')
      ) {
        regions += 1;
      }
    }
    expect(regions).toBe(1);
  });
});

describe("which save a browser is waiting for", () => {
  const PENDING_KEY = "create-flow-transfer-pending";

  /** The id in each link that was asked for, in order. */
  function sentSaveIds() {
    return vi
      .mocked(fetch)
      .mock.calls.filter(([input]) => String(input).includes("magic-link"))
      .map(([, init]) => {
        const { next } = JSON.parse(String(init?.body)) as { next: string };
        return new URL(next, "https://x.test").searchParams.get("draftSave");
      });
  }

  it("remembers the id in the link and never the address", async () => {
    await submitAddress("ana@example.org");
    await screen.findByText(save.message.checkTitle);
    const [id] = sentSaveIds();
    expect(id).toMatch(/^[0-9a-f-]{36}$/);
    expect(localStorage.getItem(PENDING_KEY)).toBe(id);
    expect(id).not.toContain("ana");
  });

  it("waits for none when the draft of an account stays with that account", async () => {
    rememberLastAccount({ id: "u1", email: "ana@example.org" });
    const own = ownCopy("u1");
    localStorage.setItem(DRAFT_KEY + own, JSON.stringify({ title: "Garden" }));
    await submitAddress("ben@example.org");
    await screen.findByText(save.message.checkTitle);
    expect(localStorage.getItem(PENDING_KEY + own)).toBeNull();
    expect(localStorage.getItem(PENDING_KEY)).toBeNull();
    expect(localStorage.getItem(DRAFT_KEY + own)).toContain("Garden");
  });

  it("remembers nothing when the send failed", async () => {
    sendStatus = 500;
    await submitAddress("ana@example.org");
    await screen.findByText(save.sendError);
    expect(localStorage.getItem(PENDING_KEY)).toBeNull();
  });

  it("says when the whole network has to wait", async () => {
    sendStatus = 429;
    refusal = { retryAfterMs: 45_000, limit: "network" };
    await submitAddress("ana@example.org");
    await screen.findByText(login.errors.networkFull.replace("{seconds}", "45"));
    expect(localStorage.getItem(PENDING_KEY)).toBeNull();
  });

  it("waits for the newest link, and for the old one when the server says it is too soon", async () => {
    const user = await submitAddressOnTestClock("ana@example.org");
    await screen.findByText(save.message.checkTitle);
    await pass(30_000);
    sendStatus = 429;
    await user.click(await screen.findByRole("button", { name: AGAIN }));
    await vi.waitFor(() => expect(sentSaveIds()).toHaveLength(2));
    const [first] = sentSaveIds();
    expect(localStorage.getItem(PENDING_KEY)).toBe(first);

    await screen.findByText(save.message.sent.replace("{email}", "ana@example.org"));
    await pass(44_000);
    expect(screen.queryByRole("button", { name: AGAIN })).toBeNull();
    expect(screen.queryByText(/Check your connection/)).toBeNull();
    await pass(1_500);
    sendStatus = 200;
    await user.click(screen.getByRole("button", { name: AGAIN }));
    await screen.findByText(save.message.sentAgainTitle);
    const ids = sentSaveIds();
    expect(new Set(ids).size).toBe(3);
    expect(localStorage.getItem(PENDING_KEY)).toBe(ids[2]);
  });
});
