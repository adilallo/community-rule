import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import CreateFlowLayoutClient from "../../app/(app)/create/CreateFlowLayoutClient";
import { FinalReviewScreen } from "../../app/(app)/create/screens/review/FinalReviewScreen";
import { AuthModalProvider } from "../../app/contexts/AuthModalContext";
import { EnabledPagesProvider } from "../../app/contexts/EnabledPagesContext";
import { MessagesProvider } from "../../app/contexts/MessagesContext";
import {
  DRAFT_KEY,
  ownCopy,
  rememberLastAccount,
  resetDraftAccount,
} from "../../lib/create/draftAccount";
import { enabledPages } from "../../lib/pageSwitches";
import messages from "../../messages/en/index";
import { act, render, screen, waitFor } from "../utils/test-utils";

const FIRST_STEP = "/create/informational";
const router = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
  refresh: vi.fn(),
  prefetch: vi.fn(),
  back: vi.fn(),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => router,
  usePathname: () => "/create/final-review",
  useSearchParams: () => new URLSearchParams(),
}));

const ana = { id: "account-ana", email: "ana@example.org" };
const ben = { id: "account-ben", email: "ben@example.org" };
const ANAS = DRAFT_KEY + ownCopy(ana.id);

/** Answers the newest session check. */
let answerSession: (_answer: Response) => Promise<void>;
const loggedIn = (user: typeof ana) => Response.json({ user });

/** As Continue on Profile does: the page load was that of Profile. */
function goToFinalReview() {
  window.history.replaceState(null, "", "/create/final-review");
  render(
    <MessagesProvider messages={messages}>
      <EnabledPagesProvider pages={enabledPages()}>
        <AuthModalProvider>
          <CreateFlowLayoutClient>
            <FinalReviewScreen />
          </CreateFlowLayoutClient>
        </AuthModalProvider>
      </EnabledPagesProvider>
    </MessagesProvider>,
  );
}

describe("Final review reached from another page of the site", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    sessionStorage.clear();
    resetDraftAccount();
    vi.spyOn(performance, "getEntriesByType").mockReturnValue([
      { name: "https://example.org/profile" } as PerformanceEntry,
    ]);
    vi.stubGlobal(
      "fetch",
      vi.fn((input: string) => {
        if (!input.includes("session")) return Response.json({ draft: null });
        return new Promise<Response>((resolve) => {
          answerSession = (answer) => act(async () => resolve(answer));
        });
      }),
    );
    rememberLastAccount(ana);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    localStorage.clear();
    sessionStorage.clear();
    resetDraftAccount();
    window.history.replaceState(null, "", "/");
  });

  const keepAnasDraft = () =>
    localStorage.setItem(ANAS, JSON.stringify({ title: "Oak Park Commons" }));

  it("stays with the account's draft, also once Finish has cleared it", async () => {
    keepAnasDraft();
    goToFinalReview();
    expect(router.replace).not.toHaveBeenCalled();
    await answerSession(loggedIn(ana));
    expect((await screen.findAllByText("Oak Park Commons"))[0]).toBeVisible();
    await act(async () => localStorage.removeItem(ANAS));
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("waits on when the session cannot be read at first", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    keepAnasDraft();
    goToFinalReview();
    await answerSession(new Response(null, { status: 503 }));
    expect(router.replace).not.toHaveBeenCalled();
    await act(() => vi.advanceTimersByTimeAsync(3_000));
    await answerSession(loggedIn(ana));
    expect((await screen.findAllByText("Oak Park Commons"))[0]).toBeVisible();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("goes to the first step once the account is known to have no draft", async () => {
    keepAnasDraft();
    goToFinalReview();
    expect(router.replace).not.toHaveBeenCalled();
    await answerSession(loggedIn(ben));
    await waitFor(() =>
      expect(router.replace).toHaveBeenCalledExactlyOnceWith(FIRST_STEP),
    );
  });

  it("goes to the first step without a wait when no draft is kept", () => {
    goToFinalReview();
    expect(router.replace).toHaveBeenCalledExactlyOnceWith(FIRST_STEP);
  });
});
