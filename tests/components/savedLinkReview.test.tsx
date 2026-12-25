import { useSyncExternalStore } from "react";
import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import { AuthModalProvider } from "../../app/contexts/AuthModalContext";
import { MessagesProvider } from "../../app/contexts/MessagesContext";
import { CreateFlowProvider } from "../../app/(app)/create/context/CreateFlowContext";
import { PostLoginDraftTransfer } from "../../app/(app)/create/PostLoginDraftTransfer";
import { SignedInDraftHydration } from "../../app/(app)/create/SignedInDraftHydration";
import { CommunityReviewScreen } from "../../app/(app)/create/screens/review/CommunityReviewScreen";
import {
  CREATE_FLOW_ANONYMOUS_KEY,
  resetAnonymousDraftWriteTracking,
} from "../../app/(app)/create/utils/anonymousDraftStorage";
import messages from "../../messages/en/index";

/** Every address the page passes through, because a wrong one is soon replaced. */
const address = vi.hoisted(() => {
  const listeners = new Set<() => void>();
  return {
    visited: [] as string[],
    current: "/",
    /** An address that is asked for but whose page has not opened yet. */
    pending: null as string | null,
    now: () => new URL(address.current, "http://localhost"),
    go: (url: string) => {
      address.visited.push(url);
      if (url === address.pending) return;
      address.current = url;
      listeners.forEach((listener) => listener());
    },
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
});
const router = vi.hoisted(() => ({
  push: (url: string) => address.go(url),
  replace: (url: string) => address.go(url),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => router,
  usePathname: () =>
    useSyncExternalStore(address.subscribe, () => address.now().pathname),
  useSearchParams: () =>
    new URLSearchParams(
      useSyncExternalStore(address.subscribe, () => address.now().search),
    ),
}));
vi.mock("../../lib/create/backendSyncEnabled", () => ({
  isBackendSyncEnabled: () => true,
}));
vi.mock("../../lib/create/pendingCommunityAvatarUpload", () => ({
  readPendingCommunityAvatarFile: vi.fn().mockResolvedValue(null),
  storePendingCommunityAvatarFile: vi.fn(),
  clearPendingCommunityAvatarFile: vi.fn().mockResolvedValue(undefined),
}));

const LINK = "/create/review?syncDraft=1&draftSave=save-1";
const FIRST_STEP = "/create/informational";
const user = { id: "u1", email: "ana@example.org" };
const loading = messages.create.draftHydration.loadingSavedProgress;

function Page() {
  const pathname = useSyncExternalStore(
    address.subscribe,
    () => address.now().pathname,
  );
  if (!pathname.startsWith("/create")) return null;
  return (
    <>
      <PostLoginDraftTransfer sessionUser={user} />
      <SignedInDraftHydration sessionUser={user} sessionResolved />
      {pathname === "/create/review" ? <CommunityReviewScreen /> : null}
    </>
  );
}

function open(url: string) {
  address.visited = [url];
  address.current = url;
  return render(
    <MessagesProvider messages={messages}>
      <AuthModalProvider>
        <CreateFlowProvider enableLocalDraftMirroring>
          <Page />
        </CreateFlowProvider>
      </AuthModalProvider>
    </MessagesProvider>,
  );
}

const draft = (payload: unknown) =>
  Response.json({ draft: payload ? { payload } : null });

/** Lets the page act on what it has before the account answers. */
const wait = (ms = 0) =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });

describe("an emailed link that opens review", () => {
  let answers: ((_value: Response) => void)[];
  const answer = async (value: Response) => {
    await act(async () => answers.shift()?.(value));
    await wait();
  };

  beforeEach(() => {
    vi.useFakeTimers();
    answers = [];
    address.pending = null;
    localStorage.clear();
    sessionStorage.clear();
    resetAnonymousDraftWriteTracking();
    vi.stubGlobal(
      "fetch",
      vi.fn(
        (_url: string, init?: RequestInit) =>
          new Promise<Response>((resolve, reject) => {
            answers.push(resolve);
            init?.signal?.addEventListener("abort", () =>
              reject(new DOMException("Aborted", "AbortError")),
            );
          }),
      ),
    );
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("waits for the account's draft and shows it", async () => {
    open(LINK);
    await wait(5_000);
    expect(address.visited).toEqual([LINK]);
    expect(screen.getByText(loading)).toBeInTheDocument();

    await answer(
      draft({ title: "Fern Street Garden", currentStep: "community-save" }),
    );
    expect(screen.getByText("Fern Street Garden")).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(loading)).not.toBeInTheDocument();
    expect(address.visited).toEqual([LINK, "/create/review"]);
  });

  it("goes to the first step once the account turns out to be empty", async () => {
    open(LINK);
    await wait(5_000);
    expect(address.visited).toEqual([LINK]);

    await answer(draft(null));
    // The ordinary load runs once the address is an ordinary one.
    await answer(draft(null));
    expect(address.visited).toEqual([LINK, "/create/review", FIRST_STEP]);
  });

  it("goes only to Profile when the draft cannot be loaded", async () => {
    open(LINK);
    await wait(5_000);
    await answer(new Response("{}", { status: 500 }));
    expect(address.visited).toEqual([LINK, "/profile"]);
  });

  it("goes only to Profile when the account never answers", async () => {
    open(LINK);
    await wait(19_900);
    expect(address.visited).toEqual([LINK]);
    await wait(200);
    expect(address.visited).toEqual([LINK, "/profile"]);
  });

  it("goes only to Profile when the browser holds a different draft without a name", async () => {
    localStorage.setItem(
      CREATE_FLOW_ANONYMOUS_KEY,
      JSON.stringify({ selectedScaleIds: ["local"] }),
    );
    open(LINK);
    await wait(5_000);
    await answer(draft({ title: "Fern Street Garden" }));
    expect(address.visited).toEqual([LINK, "/profile"]);
  });

  it("still acts on review when the person opened another step before Profile", async () => {
    address.pending = "/profile";
    open(LINK);
    await wait();
    await answer(new Response("{}", { status: 500 }));
    await wait(5_000);
    expect(address.visited).toEqual([LINK, "/profile"]);

    await act(async () => address.go("/create/community-name"));
    await act(async () => address.go("/create/review"));
    answers.splice(0, answers.length - 1);
    await answer(draft(null));
    expect(address.visited.at(-1)).toBe(FIRST_STEP);
  });

  it("does not hold up an ordinary empty visit", async () => {
    open("/create/review");
    await answer(draft(null));
    expect(address.visited).toEqual(["/create/review", FIRST_STEP]);
  });
});
