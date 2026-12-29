import { Suspense, useEffect, useState, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import { act } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import CreateFlowLayoutClient from "../../app/(app)/create/CreateFlowLayoutClient";
import {
  CREATE_FLOW_ANONYMOUS_KEY,
  resetAnonymousDraftWriteTracking,
} from "../../app/(app)/create/utils/anonymousDraftStorage";
import { SetupQuestionsScreen } from "../../app/(app)/create/screens/select/SetupQuestionsScreen";
import { cleanup, renderWithProviders, screen } from "../utils/test-utils";

const nav = vi.hoisted(() => ({ pathname: "", push: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: nav.push,
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
  }),
  usePathname: () => nav.pathname,
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("../../lib/create/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../lib/create/api")>()),
  fetchAuthSession: vi.fn(async () => ({ user: null })),
}));

let openSlowly: (_path: string) => void;
let arrive: () => void;
let loaded: string | null;
let loading: Promise<void>;

/** Like Next: the old step stays until the next one has loaded. */
function SlowRouter({ children }: { children: ReactNode }) {
  const [next, setNext] = useState<{ path: string } | null>(null);
  useEffect(() => {
    openSlowly = (path) => setNext({ path });
  }, []);
  if (!next) {
    return <CreateFlowLayoutClient>{children}</CreateFlowLayoutClient>;
  }
  if (loaded !== next.path) throw loading;
  return <h1>{next.path}</h1>;
}

const openStep = (step: string, node: ReactNode) => {
  nav.pathname = `/create/${step}`;
  renderWithProviders(
    <Suspense>
      <SlowRouter>{node}</SlowRouter>
    </Suspense>,
  );
};

beforeEach(() => {
  loaded = null;
  loading = new Promise((resolve) => {
    arrive = () => {
      loaded = nav.push.mock.lastCall?.[0];
      resolve();
    };
  });
  nav.push.mockReset().mockImplementation((path: string) => openSlowly(path));
  localStorage.setItem(
    CREATE_FLOW_ANONYMOUS_KEY,
    JSON.stringify({ title: "Oak Park Commons" }),
  );
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  resetAnonymousDraftWriteTracking();
});

describe("The button that opens the next step", () => {
  it("says Opening until the step is there, and opens it once", async () => {
    openStep("setup-questions", <SetupQuestionsScreen />);
    const skip = await screen.findByRole("button", { name: "Skip" });
    await userEvent.click(skip);
    expect(skip).toHaveAttribute("aria-busy", "true");
    expect(skip).toBeEnabled();
    expect(await screen.findByRole("button", { name: "Opening" })).toBe(skip);

    await userEvent.click(skip);
    expect(nav.push).toHaveBeenCalledOnce();

    await act(async () => arrive());
    expect(
      screen.getByRole("heading", { name: "/create/community-upload" }),
    ).toBeInTheDocument();
  });

  it("leaves Back its word, and Back still works while a step is slow", async () => {
    openStep("setup-questions", <SetupQuestionsScreen />);
    await userEvent.click(await screen.findByRole("button", { name: "Skip" }));
    await screen.findByRole("button", { name: "Opening" });

    const back = screen.getByRole("button", {
      name: "Back",
    });
    await userEvent.click(back);
    await userEvent.click(back);
    expect(nav.push).toHaveBeenCalledTimes(2);
    expect(back).toBeInTheDocument();
  });
});
