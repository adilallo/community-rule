import { act, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthModalProvider } from "../../app/contexts/AuthModalContext";
import { MessagesProvider } from "../../app/contexts/MessagesContext";
import messages from "../../messages/en/index";
import { SignedInDraftHydration } from "../../app/(app)/create/SignedInDraftHydration";
import {
  CreateFlowProvider,
  useCreateFlow,
} from "../../app/(app)/create/context/CreateFlowContext";

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => router,
  usePathname: () => "/create/community-name",
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("../../lib/create/backendSyncEnabled", () => ({
  isBackendSyncEnabled: () => true,
}));

const user = { id: "u1", email: "ana@example.org" };

/** Every render, so a wrong one between two right ones is seen. */
let seen: string[] = [];

function Probe() {
  const { state, draftRead } = useCreateFlow();
  const now = `${draftRead ? "read" : "unread"}:${state.title ?? ""}`;
  seen.push(now);
  return <p>{now}</p>;
}

const page = () =>
  render(
    <MessagesProvider messages={messages}>
      <AuthModalProvider>
        <CreateFlowProvider enableLocalDraftMirroring>
          <SignedInDraftHydration sessionUser={user} sessionResolved />
          <Probe />
        </CreateFlowProvider>
      </AuthModalProvider>
    </MessagesProvider>,
  );

describe("draftRead with a draft on the account", () => {
  let answer: (_value: Response | Error) => void;

  beforeEach(() => {
    seen = [];
    window.localStorage.clear();
    window.sessionStorage.clear();
    vi.stubGlobal(
      "fetch",
      vi.fn(
        () =>
          new Promise<Response>((resolve, reject) => {
            answer = (value) =>
              value instanceof Error ? reject(value) : resolve(value);
          }),
      ),
    );
  });

  it("waits for the account's draft", async () => {
    page();
    expect(screen.getByText("unread:")).toBeInTheDocument();
    await act(async () =>
      answer(
        Response.json({ draft: { payload: { title: "Fern Street Garden" } } }),
      ),
    );
    expect(
      await screen.findByText("read:Fern Street Garden"),
    ).toBeInTheDocument();
    expect(seen).not.toContain("read:");
  });

  it("is true after the account's draft could not be loaded", async () => {
    page();
    expect(screen.getByText("unread:")).toBeInTheDocument();
    await act(async () => answer(new Response("{}", { status: 500 })));
    expect(await screen.findByText("read:")).toBeInTheDocument();
  });
});
