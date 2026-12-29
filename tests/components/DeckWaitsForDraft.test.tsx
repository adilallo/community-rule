import { useEffect } from "react";
import { act, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import CreateFlowLayoutClient from "../../app/(app)/create/CreateFlowLayoutClient";
import { useCreateFlow } from "../../app/(app)/create/context/CreateFlowContext";
import { useMethodCardDeckOrdering } from "../../app/(app)/create/hooks/useMethodCardDeckOrdering";
import { CommunicationMethodsScreen } from "../../app/(app)/create/screens/card/CommunicationMethodsScreen";
import type { CreateFlowState } from "../../app/(app)/create/types";
import { CREATE_FLOW_ANONYMOUS_KEY } from "../../app/(app)/create/utils/anonymousDraftStorage";
import { writeOpenCard } from "../../app/(app)/create/utils/openCardStorage";
import { AuthModalProvider } from "../../app/contexts/AuthModalContext";
import { MessagesProvider } from "../../app/contexts/MessagesContext";
import { openMethodCardWorkingCopy } from "../../lib/create/methodCardWorkingCopy";
import messages from "../../messages/en/index";
import { forgetStoredDraft } from "../utils/test-utils";

const router = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
  prefetch: vi.fn(),
  back: vi.fn(),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => router,
  usePathname: () => "/create/communication-methods",
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("../../lib/create/backendSyncEnabled", () => ({
  isBackendSyncEnabled: () => true,
}));

const DRAFT: CreateFlowState = {
  title: "Tern Street Tool Library",
  currentStep: "communication-methods",
  selectedOrganizationTypeIds: ["workersCoop"],
  selectedScaleIds: ["regional"],
  selectedCommunitySizeIds: ["thirteenToOneHundred"],
  selectedMaturityIds: ["established"],
};
const LOADING = messages.create.customRule.recommendations.loading;
const user = { id: "u1", email: "ana@example.org" };

/** Every order of cards the deck was ready to show, one after the other. */
let shown: string[] = [];
let answers: Record<string, (_value: Response | Error) => void> = {};

function Orders() {
  const { state } = useCreateFlow();
  const deck = useMethodCardDeckOrdering(
    "communication",
    messages.create.customRule.communication.methods,
    state.selectedCommunicationMethodIds ?? [],
  );
  useEffect(() => {
    if (deck.recommendationsReady) shown.push(deck.compactCardIds.join());
  });
  return null;
}

const openDeck = () =>
  render(
    <MessagesProvider messages={messages}>
      <AuthModalProvider>
        <CreateFlowLayoutClient>
          <CommunicationMethodsScreen />
          <Orders />
        </CreateFlowLayoutClient>
      </AuthModalProvider>
    </MessagesProvider>,
  );
const answer = (path: string, value: Response | Error) =>
  act(async () => answers[path](value));
const cards = () =>
  [...document.querySelectorAll("[data-card-id]")].filter(
    (card) => !card.closest('[aria-hidden="true"]'),
  );
const grayCards = () =>
  document.querySelectorAll('[aria-hidden="true"] [data-card-id]');

beforeEach(() => {
  shown = [];
  answers = {};
  vi.stubGlobal(
    "fetch",
    vi.fn(
      (path: string) =>
        new Promise<Response>((resolve, reject) => {
          answers[path] = (value) =>
            value instanceof Error ? reject(value) : resolve(value);
        }),
    ),
  );
});
afterEach(() => {
  forgetStoredDraft();
  sessionStorage.clear();
  router.prefetch.mockClear();
  vi.unstubAllGlobals();
});

describe("a deck opened by a reload", () => {
  it.each([
    ["answers", () => Response.json({ user: null })],
    ["fails", () => new Error("offline")],
  ])(
    "shows no card before the session request %s, then one order only",
    async (_name, session) => {
      localStorage.setItem(CREATE_FLOW_ANONYMOUS_KEY, JSON.stringify(DRAFT));
      openDeck();
      expect(cards()).toHaveLength(0);
      expect(screen.getByText(LOADING)).toHaveAttribute("role", "status");
      const expected = grayCards().length;
      expect(expected).toBeGreaterThan(0);
      await answer("/api/auth/session", session());
      expect(cards()).toHaveLength(expected);
      expect(grayCards()).toHaveLength(0);
      expect(new Set(shown).size).toBe(1);
    },
  );

  it("keeps Confirm off and fades the cards in once they are there", async () => {
    localStorage.setItem(
      CREATE_FLOW_ANONYMOUS_KEY,
      JSON.stringify({ ...DRAFT, selectedCommunicationMethodIds: ["signal"] }),
    );
    openDeck();
    const confirm = screen.getByRole("button", {
      name: messages.create.footer.confirmCommunication,
    });
    const deck = document.querySelector('[data-figma-node="19750:19149"]');
    expect(confirm).toBeDisabled();
    expect(deck).not.toHaveClass("motion-fade");
    await answer("/api/auth/session", Response.json({ user: null }));
    expect(confirm).toBeEnabled();
    expect(deck).toHaveClass("motion-fade");
  });

  it("fetches the next card step ahead", async () => {
    openDeck();
    await answer("/api/auth/session", Response.json({ user: null }));
    expect(router.prefetch.mock.calls).toEqual([
      ["/create/membership-methods", { kind: "full" }],
    ]);
  });

  it("shows the cards when there is no draft", async () => {
    openDeck();
    await answer("/api/auth/session", Response.json({ user: null }));
    expect(cards().length).toBeGreaterThan(0);
  });

  it("waits for a draft on the account, then shows its order only", async () => {
    openDeck();
    await answer("/api/auth/session", Response.json({ user }));
    expect(cards()).toHaveLength(0);
    await answer(
      "/api/drafts/me",
      Response.json({ draft: { payload: DRAFT } }),
    );
    expect(cards().length).toBeGreaterThan(0);
    expect(new Set(shown).size).toBe(1);
  });

  it("shows the cards when the account's draft could not be loaded", async () => {
    openDeck();
    await answer("/api/auth/session", Response.json({ user }));
    await answer("/api/drafts/me", new Response("{}", { status: 500 }));
    expect(cards().length).toBeGreaterThan(0);
  });

  it("opens the card that was being written only once the draft is there", async () => {
    localStorage.setItem(CREATE_FLOW_ANONYMOUS_KEY, JSON.stringify(DRAFT));
    const opened = openMethodCardWorkingCopy(DRAFT, "communication", "signal");
    writeOpenCard({
      place: "communication",
      opened,
      copy: { ...opened, name: "Signal for shifts" },
    });
    openDeck();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await answer("/api/auth/session", Response.json({ user: null }));
    expect(
      screen.getByRole("dialog", { name: "Signal for shifts" }),
    ).toBeInTheDocument();
  });
});
