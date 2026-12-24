import { beforeEach, describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import CreateFlowLayoutClient from "../../app/(app)/create/CreateFlowLayoutClient";
import { CreateFlowTextFieldScreen } from "../../app/(app)/create/screens/text/CreateFlowTextFieldScreen";
import { useAuthModal } from "../../app/contexts/AuthModalContext";
import messages from "../../messages/en/index";
import { renderWithProviders, screen, within } from "../utils/test-utils";

const nav = vi.hoisted(() => ({ path: "/create/community-save" }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    refresh: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
  }),
  usePathname: () => nav.path,
  useSearchParams: () => new URLSearchParams(),
}));

const login = messages.pages.login;
const save = messages.create.community.communitySave;
let sendStatus: number;

function OpenLogin() {
  const { openLogin } = useAuthModal();
  return (
    <button type="button" onClick={() => openLogin()}>
      open login
    </button>
  );
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  nav.path = "/create/community-save";
  sendStatus = 200;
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
                      details: { retryAfterMs: 45_000 },
                    }
                  : { error: { code: "internal_error", message: "ECONNREFUSED" } },
            ),
            { status: sendStatus },
          )
        : new Response('{"user":null}', { status: 200 }),
    ),
  );
});

async function submitAddress(address: string) {
  const user = userEvent.setup();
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
    await screen.findByText(save.sentToastTitle);
    await expectLoginStartsWith(user, "ana@example.org");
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
    const toast = await screen.findByText(save.sentToastTitle);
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

  it("says how long to wait when Resend is pressed too soon", async () => {
    const user = await submitAddress("ana@example.org");
    await screen.findByText(save.sentToastTitle);
    sendStatus = 429;
    await user.click(screen.getByRole("button", { name: save.sentToastAction }));
    expect(
      await screen.findByText(
        login.errors.rateLimited.replace("{seconds}", "45"),
      ),
    ).toBeInTheDocument();
  });

  it("turns Exit into Save and exit once an address has been sent", async () => {
    await submitAddress("ana@example.org");
    await screen.findByText(save.sentToastTitle);
    expect(
      await screen.findByRole("button", { name: messages.create.topNav.saveAndExit }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: messages.create.topNav.exit }),
    ).not.toBeInTheDocument();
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
    await screen.findByText(save.sentToastTitle);
    const [id] = sentSaveIds();
    expect(id).toMatch(/^[0-9a-f-]{36}$/);
    expect(localStorage.getItem(PENDING_KEY)).toBe(id);
    expect(id).not.toContain("ana");
  });

  it("remembers nothing when the send failed", async () => {
    sendStatus = 500;
    await submitAddress("ana@example.org");
    await screen.findByText(save.sendError);
    expect(localStorage.getItem(PENDING_KEY)).toBeNull();
  });

  it("waits for the newest link after Resend, and for the old one when Resend fails", async () => {
    const user = await submitAddress("ana@example.org");
    await screen.findByText(save.sentToastTitle);
    sendStatus = 429;
    await user.click(screen.getByRole("button", { name: save.sentToastAction }));
    await screen.findByText(login.errors.rateLimited.replace("{seconds}", "45"));
    const [first] = sentSaveIds();
    expect(localStorage.getItem(PENDING_KEY)).toBe(first);

    sendStatus = 200;
    await user.click(screen.getByRole("button", { name: save.sentToastAction }));
    await vi.waitFor(() => {
      const ids = sentSaveIds();
      expect(ids).toHaveLength(3);
      expect(localStorage.getItem(PENDING_KEY)).toBe(ids[2]);
    });
    expect(new Set(sentSaveIds()).size).toBe(3);
  });
});
