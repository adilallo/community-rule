import { Suspense, useState } from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import { renderWithProviders } from "../utils/test-utils";
import { useAuthModal } from "../../app/contexts/AuthModalContext";

const { navMock } = vi.hoisted(() => ({
  navMock: {
    pathname: "/",
    searchParams: new URLSearchParams(),
    replace: vi.fn(),
  },
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    replace: navMock.replace,
    push: vi.fn(),
    prefetch: vi.fn(),
    refresh: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
  }),
  usePathname: () => navMock.pathname,
  useSearchParams: () => navMock.searchParams,
}));

vi.mock("../../lib/create/api", () => ({
  requestMagicLink: vi.fn(),
}));

vi.mock("../../app/(app)/create/utils/anonymousDraftStorage", async (importOriginal) => {
  const actual =
    await importOriginal<
      typeof import("../../app/(app)/create/utils/anonymousDraftStorage")
    >();
  return {
    ...actual,
    setTransferPendingFlag: vi.fn(),
  };
});

import { requestMagicLink } from "../../lib/create/api";
import { setTransferPendingFlag } from "../../app/(app)/create/utils/anonymousDraftStorage";

function LoginTrigger() {
  const { openLogin, closeLogin } = useAuthModal();
  const [leftCompleted, setLeftCompleted] = useState(false);
  const [leftFlow, setLeftFlow] = useState(0);
  const [sentTo, setSentTo] = useState("");
  return (
    <div>
      <button type="button" onClick={() => openLogin()}>
        Open login modal
      </button>
      <button
        type="button"
        onClick={() =>
          openLogin({
            variant: "saveProgress",
            nextPath: "/create/community-structure?syncDraft=1",
          })
        }
      >
        Open save progress
      </button>
      <button
        type="button"
        onClick={() =>
          openLogin({
            variant: "keepRule",
            nextPath: "/create/completed",
          })
        }
      >
        Open keep rule
      </button>
      <button
        type="button"
        onClick={() =>
          openLogin({
            variant: "keepRule",
            nextPath: "/create/completed",
            onDismiss: () => setLeftCompleted(true),
          })
        }
      >
        Open keep rule then leave
      </button>
      <button
        type="button"
        onClick={() =>
          openLogin({
            variant: "invite",
            nextPath: "/create/confirm-stakeholders?syncDraft=1",
          })
        }
      >
        Open invite login
      </button>
      <button type="button" onClick={() => openLogin({ variant: "share" })}>
        Open Share login
      </button>
      <button
        type="button"
        onClick={() =>
          openLogin({
            variant: "saveProgress",
            onDismiss: () => setLeftFlow((n) => n + 1),
            onSent: setSentTo,
          })
        }
      >
        Open save and exit
      </button>
      <button type="button" onClick={() => closeLogin()}>
        Close from outside
      </button>
      {leftCompleted ? <p>Left completed</p> : null}
      <p>Left the flow: {leftFlow}</p>
      <p>Sent to: {sentTo}</p>
    </div>
  );
}

/** The id in the link's return path, which the browser has to remember as well. */
function sentSaveId(): string {
  const nextPath = vi.mocked(requestMagicLink).mock.calls.at(-1)?.[1] ?? "";
  return new URLSearchParams(nextPath.split("?")[1]).get("draftSave") ?? "none";
}

describe("AuthModalProvider (header overlay)", () => {
  beforeEach(() => {
    vi.mocked(requestMagicLink).mockReset();
    vi.mocked(setTransferPendingFlag).mockReset();
    navMock.replace.mockReset();
    navMock.pathname = "/";
    navMock.searchParams = new URLSearchParams();
    window.sessionStorage.clear();
  });

  it("opens the dimmed overlay with LoginForm when openLogin is called", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <Suspense fallback={null}>
        <LoginTrigger />
      </Suspense>,
    );
    await user.click(screen.getByRole("button", { name: /open login modal/i }));
    await waitFor(() => {
      expect(screen.getByRole("dialog")).toBeInTheDocument();
    });
    const backdrop = screen.getByRole("dialog").parentElement;
    expect(backdrop).toHaveClass("before:bg-black/60");
    expect(
      screen.getByRole("heading", { name: /log in to communityrule/i }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /back to home/i }),
    ).not.toBeInTheDocument();
  });

  it("closes overlay when closeLogin is called", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <Suspense fallback={null}>
        <LoginTrigger />
      </Suspense>,
    );
    await user.click(screen.getByRole("button", { name: /open login modal/i }));
    await waitFor(() => {
      expect(screen.getByRole("dialog")).toBeInTheDocument();
    });
    await user.click(
      screen.getByRole("button", { name: /close from outside/i }),
    );
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });

  it("saveProgress openLogin wires magicLinkNextPath and transfer flag on success", async () => {
    const user = userEvent.setup();
    vi.mocked(requestMagicLink).mockResolvedValue({ ok: true });
    renderWithProviders(
      <Suspense fallback={null}>
        <LoginTrigger />
      </Suspense>,
    );
    await user.click(
      screen.getByRole("button", { name: /open save progress/i }),
    );
    await waitFor(() => {
      expect(screen.getByRole("dialog")).toBeInTheDocument();
    });
    expect(
      screen.queryByRole("button", { name: /continue without saving/i }),
    ).not.toBeInTheDocument();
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
          /^\/create\/community-structure\?syncDraft=1&draftSave=[\w-]{36}$/,
        ),
        undefined,
      );
    });
    expect(setTransferPendingFlag).toHaveBeenCalledWith(sentSaveId());
  });

  describe("saveProgress opened by Save and exit", () => {
    async function openSaveAndExit() {
      const user = userEvent.setup();
      vi.mocked(requestMagicLink).mockResolvedValue({ ok: true });
      renderWithProviders(
        <Suspense fallback={null}>
          <LoginTrigger />
        </Suspense>,
      );
      await user.click(
        screen.getByRole("button", { name: /open save and exit/i }),
      );
      await screen.findByRole("dialog");
      return user;
    }

    it("leaves without an email, and does not leave when it is only closed", async () => {
      const user = await openSaveAndExit();
      await user.keyboard("{Escape}");
      expect(screen.getByText("Left the flow: 0")).toBeInTheDocument();

      await user.click(
        screen.getByRole("button", { name: /open save and exit/i }),
      );
      const [leave] = await screen.findAllByRole("button", {
        name: /leave without an email/i,
      });
      await user.click(leave);
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(screen.getByText("Left the flow: 1")).toBeInTheDocument();
    });

    it("names the address, then leaves when the sent message is closed", async () => {
      const user = await openSaveAndExit();
      await user.type(
        screen.getByRole("textbox", { name: /email address/i }),
        "guest@example.com",
      );
      await user.click(
        screen.getByRole("button", { name: /send login link/i }),
      );
      expect(
        await screen.findByText("Sent to: guest@example.com"),
      ).toBeInTheDocument();
      expect(screen.getByText("Left the flow: 0")).toBeInTheDocument();
      const [, footerClose] = screen.getAllByRole("button", { name: "Close" });
      await user.click(footerClose);
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(screen.getByText("Left the flow: 1")).toBeInTheDocument();
    });
  });

  it("keepRule openLogin does not set transfer pending", async () => {
    const user = userEvent.setup();
    vi.mocked(requestMagicLink).mockResolvedValue({ ok: true });
    renderWithProviders(
      <Suspense fallback={null}>
        <LoginTrigger />
      </Suspense>,
    );
    await user.click(screen.getByRole("button", { name: /^open keep rule$/i }));
    await waitFor(() => {
      expect(screen.getByRole("dialog")).toBeInTheDocument();
    });
    expect(
      screen.getByRole("heading", {
        name: /log in to keep this rule on your profile/i,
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
        "/create/completed",
        undefined,
      );
    });
    expect(setTransferPendingFlag).not.toHaveBeenCalled();
  });

  it("keepRule continue without saving closes the overlay", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <Suspense fallback={null}>
        <LoginTrigger />
      </Suspense>,
    );
    await user.click(screen.getByRole("button", { name: /^open keep rule$/i }));
    await waitFor(() => {
      expect(screen.getByRole("dialog")).toBeInTheDocument();
    });
    await user.click(
      screen.getByRole("button", { name: /continue without saving/i }),
    );
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(screen.queryByText("Left completed")).not.toBeInTheDocument();
  });

  it("keepRule onDismiss runs when continue without saving is pressed", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <Suspense fallback={null}>
        <LoginTrigger />
      </Suspense>,
    );
    await user.click(
      screen.getByRole("button", { name: /open keep rule then leave/i }),
    );
    await waitFor(() => {
      expect(screen.getByRole("dialog")).toBeInTheDocument();
    });
    await user.click(
      screen.getByRole("button", { name: /continue without saving/i }),
    );
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(screen.getByText("Left completed")).toBeInTheDocument();
  });

  it("invite openLogin shows back-to-rule and attaches a draft", async () => {
    const user = userEvent.setup();
    window.localStorage.setItem(
      "create-flow-anonymous",
      JSON.stringify({ title: "Guest draft" }),
    );
    vi.mocked(requestMagicLink).mockResolvedValue({ ok: true });
    renderWithProviders(
      <Suspense fallback={null}>
        <LoginTrigger />
      </Suspense>,
    );
    await user.click(screen.getByRole("button", { name: /open invite login/i }));
    await waitFor(() => {
      expect(screen.getByRole("dialog")).toBeInTheDocument();
    });
    expect(
      screen.getByRole("heading", { name: /log in to invite your members/i }),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole("button", { name: /back to your rule/i }).length,
    ).toBeGreaterThan(0);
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

  it("goes back to the Rule from the login that Share opens", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <Suspense fallback={null}>
        <LoginTrigger />
      </Suspense>,
    );
    await user.click(screen.getByRole("button", { name: "Open Share login" }));
    expect(
      await screen.findByRole("dialog", { name: "Log in to share this Rule" }),
    ).toBeInTheDocument();
    await user.click(
      screen.getAllByRole("button", { name: "← Back to your Rule" })[0],
    );
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });
});
