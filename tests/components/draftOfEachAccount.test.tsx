import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderToString } from "react-dom/server";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import CreateFlowLayoutClient from "../../app/(app)/create/CreateFlowLayoutClient";
import { CreateFlowTextFieldScreen } from "../../app/(app)/create/screens/text/CreateFlowTextFieldScreen";
import {
  DRAFT_KEY,
  ownCopy,
  rememberLastAccount,
  resetDraftAccount,
} from "../../lib/create/draftAccount";
import messages from "../../messages/en/index";
import { act, render, screen, waitFor } from "../utils/test-utils";
import { enabledPages } from "../../lib/pageSwitches";
import { AuthModalProvider } from "../../app/contexts/AuthModalContext";
import { EnabledPagesProvider } from "../../app/contexts/EnabledPagesContext";
import { MessagesProvider } from "../../app/contexts/MessagesContext";

const copy = messages.create.topNav;
const PATH = "/create/community-name";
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

const ana = { id: "account-ana", email: "ana@example.org" };
const ben = { id: "account-ben", email: "ben@example.org" };
const ANAS = DRAFT_KEY + ownCopy(ana.id);
const BENS = DRAFT_KEY + ownCopy(ben.id);

/** Answers the session check of the page that is open. */
let answerSession: (_user: typeof ana | null) => Promise<void>;

const createPage = (serverAccount?: string | null) => (
  <MessagesProvider messages={messages}>
    <EnabledPagesProvider pages={enabledPages()}>
      <AuthModalProvider>
        <CreateFlowLayoutClient serverAccount={serverAccount}>
          <CreateFlowTextFieldScreen
            messageNamespace="create.community.communityName"
            stateField="title"
            maxLength={48}
          />
        </CreateFlowLayoutClient>
      </AuthModalProvider>
    </EnabledPagesProvider>
  </MessagesProvider>
);

function loadCreate(serverAccount?: string | null) {
  const container = document.createElement("div");
  document.body.append(container);
  container.innerHTML = renderToString(createPage(serverAccount));
  return render(createPage(serverAccount), { container, hydrate: true });
}

/** From another page of the site, or with the back button. */
function goToCreate(serverAccount?: string | null) {
  window.history.replaceState(null, "", PATH);
  return render(createPage(serverAccount));
}

const field = () => screen.getByRole("textbox");
/** Before the session has answered, only the way out tells of a stored draft. */
const wayOut = () =>
  screen.findByRole("button", {
    name: new RegExp(`^(${copy.exit}|${copy.saveAndExit})$`),
  });
const titleIn = (name: string) =>
  JSON.parse(localStorage.getItem(name) ?? "{}").title;

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  resetDraftAccount();
  window.history.replaceState(null, "", PATH);
  vi.spyOn(performance, "getEntriesByType").mockReturnValue([
    { name: `https://example.org${PATH}` } as PerformanceEntry,
  ]);
  vi.stubGlobal(
    "fetch",
    vi.fn((input: string) => {
      if (!input.includes("session")) return Response.json({ draft: null });
      return new Promise<Response>((resolve) => {
        answerSession = (user) =>
          act(async () => resolve(Response.json({ user })));
      });
    }),
  );
  rememberLastAccount(ana);
  localStorage.setItem(ANAS, JSON.stringify({ title: "Garden" }));
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
  sessionStorage.clear();
  resetDraftAccount();
  window.history.replaceState(null, "", "/");
});

describe("Create opens the draft of the account that is logged in", () => {
  it("knows of it before the session has answered when the page load says who it is", async () => {
    loadCreate(ana.id);
    expect(await wayOut()).toHaveTextContent(copy.saveAndExit);
    await answerSession(ana);
    await waitFor(() => expect(field()).toHaveValue("Garden"));
  });

  it.each([
    ["another account", ben.id],
    ["no answer", undefined],
  ])("waits for the session with %s from the page load", async (_who, id) => {
    loadCreate(id);
    expect(await wayOut()).toHaveTextContent(copy.exit);
    expect(field()).toHaveValue("");
    await answerSession(ana);
    await waitFor(() => expect(field()).toHaveValue("Garden"));
  });

  it("asks again after Profile and a login in another tab", async () => {
    const first = loadCreate(ana.id);
    await answerSession(ana);
    await waitFor(() => expect(field()).toHaveValue("Garden"));
    first.unmount();
    window.history.replaceState(null, "", "/profile");
    await act(async () => {});
    rememberLastAccount(ben);

    goToCreate(ana.id);
    expect(await wayOut()).toHaveTextContent(copy.exit);
    expect(field()).toHaveValue("");
    await answerSession(ben);
    expect(field()).toHaveValue("");

    await userEvent.type(field(), "Tenants");
    await waitFor(() => expect(titleIn(BENS)).toBe("Tenants"));
    expect(titleIn(ANAS)).toBe("Garden");
    expect(localStorage.getItem(DRAFT_KEY)).toBeNull();
  });

  it("keeps what is typed before the session has answered", async () => {
    loadCreate();
    await userEvent.type(field(), "Tenants");
    await answerSession(ben);
    expect(field()).toHaveValue("Tenants");
    await waitFor(() => expect(titleIn(BENS)).toBe("Tenants"));
    expect(titleIn(ANAS)).toBe("Garden");
  });
});
