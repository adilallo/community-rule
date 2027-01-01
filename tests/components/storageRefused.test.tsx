import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import CreateFlowLayoutClient from "../../app/(app)/create/CreateFlowLayoutClient";
import { CreateFlowTextFieldScreen } from "../../app/(app)/create/screens/text/CreateFlowTextFieldScreen";
import messages from "../../messages/en/index";
import {
  renderWithProviders,
  screen,
  waitFor,
  within,
} from "../utils/test-utils";

const router = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
  refresh: vi.fn(),
  prefetch: vi.fn(),
  back: vi.fn(),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => router,
  usePathname: () => "/create/community-name",
  useSearchParams: () => new URLSearchParams(),
}));

const copy = messages.create.topNav;
const login = messages.pages.login;
const DRAFT_KEY = "create-flow-anonymous";
const PENDING_KEY = "create-flow-transfer-pending";
const EMAIL = "ana@example.org";
const OLD = { title: "Oak Street Garden" };
const NEW_NAME = "Oak Street Garden North";

let sessionUser: { id: string; email: string } | null;
let saveDraft: () => Response;

const bodies = (path: string, method: string) =>
  vi
    .mocked(fetch)
    .mock.calls.filter(
      ([url, init]) => String(url).includes(path) && init?.method === method,
    )
    .map(([, init]) => JSON.parse(String(init?.body ?? "{}")));

/** Reads what is there and takes nothing more, as a browser without room does. */
function fillStorage() {
  const spy = vi.spyOn(Storage.prototype, "setItem");
  spy.mockImplementation(() => {
    throw new DOMException("full", "QuotaExceededError");
  });
  return () => spy.mockRestore();
}

/** Even naming the storage throws, as with all site data blocked. */
function blockStorage() {
  const refuse = () => {
    throw new DOMException("denied", "SecurityError");
  };
  const spies = [
    vi.spyOn(window, "localStorage", "get").mockImplementation(refuse),
    vi.spyOn(window, "sessionStorage", "get").mockImplementation(refuse),
  ];
  return () => spies.forEach((spy) => spy.mockRestore());
}

beforeEach(() => {
  vi.clearAllMocks();
  sessionUser = null;
  saveDraft = () =>
    Response.json({
      draft: { payload: {}, updatedAt: "2026-01-01T00:00:00.000Z" },
    });
  localStorage.clear();
  sessionStorage.clear();
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string, init?: RequestInit) => {
      if (input.includes("session"))
        return Response.json({ user: sessionUser });
      if (input.includes("/api/drafts/me")) {
        return init?.method === "PUT"
          ? saveDraft()
          : Response.json({ draft: null });
      }
      return Response.json({ ok: true });
    }),
  );
});

afterEach(() => {
  vi.restoreAllMocks();
});

async function writeName(more: string) {
  const user = userEvent.setup();
  renderWithProviders(
    <CreateFlowLayoutClient>
      <CreateFlowTextFieldScreen
        messageNamespace="create.community.communityName"
        stateField="title"
        maxLength={48}
      />
    </CreateFlowLayoutClient>,
  );
  await screen.findByRole("button", {
    name: new RegExp(`^(${copy.saveAndExit}|${copy.exit})$`),
  });
  await user.type(screen.getByRole("textbox"), more);
  return user;
}

const notice = () => screen.queryAllByText(/no room to save your answers/);
const pressSave = async (user: ReturnType<typeof userEvent.setup>) =>
  user.click(await screen.findByRole("button", { name: copy.saveAndExit }));
const loginDialog = () =>
  screen.findByRole("dialog", { name: login.saveProgressTitle });

describe.each([
  ["is full", fillStorage, " North"],
  ["is blocked", blockStorage, NEW_NAME],
])("answers while the browser's storage %s", (_what, refuse, typed) => {
  let giveRoom = () => {};
  beforeEach(() => {
    if (typed === " North")
      localStorage.setItem(DRAFT_KEY, JSON.stringify(OLD));
    giveRoom = refuse();
  });
  afterEach(() => giveRoom());

  it("says so once, however much is typed, and no more once there is room", async () => {
    const user = await writeName(typed);
    await waitFor(() => expect(notice()).toHaveLength(1));
    await user.type(screen.getByRole("textbox"), "s");
    expect(notice()).toHaveLength(1);

    giveRoom();
    await user.type(screen.getByRole("textbox"), "ide");
    await waitFor(() => expect(notice()).toHaveLength(0));
    expect(JSON.parse(localStorage.getItem(DRAFT_KEY) ?? "{}").title).toBe(
      `${NEW_NAME}side`,
    );
  });

  it("stays away once closed, until the browser takes an answer and refuses again", async () => {
    const user = await writeName(typed);
    await waitFor(() => expect(notice()).toHaveLength(1));
    await user.click(screen.getByRole("button", { name: /close/i }));
    await waitFor(() => expect(notice()).toHaveLength(0));
    await user.type(screen.getByRole("textbox"), "s");
    expect(notice()).toHaveLength(0);

    giveRoom();
    await user.type(screen.getByRole("textbox"), "i");
    giveRoom = refuse();
    await user.type(screen.getByRole("textbox"), "d");
    await waitFor(() => expect(notice()).toHaveLength(1));
  });

  it("never tells a guest who saves and exits that they are saved", async () => {
    const user = await writeName(typed);
    await pressSave(user);
    const dialog = await loginDialog();
    expect(dialog).not.toHaveTextContent(login.saveProgressSubtitle);
    expect(dialog).toHaveTextContent(/no room to save your answers/);
  });

  it.each(["the notice", "Save and exit"])(
    "sends what is on the page with the link asked for from %s",
    async (from) => {
      const user = await writeName(typed);
      if (from === "Save and exit") await pressSave(user);
      else
        await user.click(await screen.findByRole("button", { name: "Log in" }));
      const dialog = await loginDialog();
      await user.type(within(dialog).getByRole("textbox"), EMAIL);
      await user.click(
        within(dialog).getByRole("button", { name: login.sendMagicLink }),
      );
      await screen.findByRole("dialog", { name: login.successTitle });
      expect(bodies("magic-link", "POST")).toMatchObject([
        { email: EMAIL, draft: { title: NEW_NAME } },
      ]);
      giveRoom();
      // The mark would put the browser's older answers over the ones just sent.
      expect(localStorage.getItem(PENDING_KEY)).toBeNull();
    },
  );

  it("saves them to the account of someone logged in, and says only that", async () => {
    sessionUser = { id: "u1", email: EMAIL };
    const user = await writeName(typed);
    await waitFor(() => expect(notice()).toHaveLength(1));
    expect(screen.getByText("Save and exit to keep them.")).toBeVisible();
    expect(screen.queryByText("Log in to keep them.")).toBeNull();

    saveDraft = () => Response.json({ error: {} }, { status: 500 });
    await pressSave(user);
    await screen.findByText(copy.draftSaveBannerTitle);
    expect(
      screen.queryByText(copy.draftSaveBannerDescription),
    ).not.toBeInTheDocument();
    expect(router.push).not.toHaveBeenCalled();

    saveDraft = () =>
      Response.json({
        draft: { payload: {}, updatedAt: "2026-01-01T00:00:00.000Z" },
      });
    await pressSave(user);
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/profile"));
    expect(bodies("/api/drafts/me", "PUT").at(-1)).toMatchObject({
      payload: { title: NEW_NAME },
    });
  });
});
