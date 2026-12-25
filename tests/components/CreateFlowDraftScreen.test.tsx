import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import CreateFlowLayoutClient from "../../app/(app)/create/CreateFlowLayoutClient";
import { InformationalScreen } from "../../app/(app)/create/screens/informational/InformationalScreen";
import {
  CREATE_FLOW_ANONYMOUS_KEY,
  setTransferPendingFlag,
} from "../../app/(app)/create/utils/anonymousDraftStorage";
import type { CreateFlowState } from "../../app/(app)/create/types";
import {
  deleteServerDraft,
  fetchAuthSession,
  loadServerDraft,
  saveDraftToServer,
} from "../../lib/create/api";
import messages from "../../messages/en/index";
import {
  cleanup,
  renderWithProviders as render,
  screen,
  waitFor,
} from "../utils/test-utils";

const nav = vi.hoisted(() => ({
  router: {
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
  },
}));

vi.mock("next/navigation", () => ({
  useRouter: () => nav.router,
  usePathname: () => "/create/informational",
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("../../lib/create/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../lib/create/api")>()),
  fetchAuthSession: vi.fn(),
  loadServerDraft: vi.fn(),
  deleteServerDraft: vi.fn(),
  saveDraftToServer: vi.fn(),
}));

const copy = messages.create.community.informational;
const { keep, createRule } = messages.draftQuestion;
const revision = "2026-12-01T00:00:00.000Z";
const draft: CreateFlowState = {
  title: "Oak Court",
  currentStep: "community-size",
};
const accountDraft: CreateFlowState = {
  title: "Riverside Food Shelf",
  currentStep: "core-values",
  serverDraftRevision: revision,
};

const stored = () =>
  JSON.parse(
    window.localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY) ?? "null",
  ) as CreateFlowState | null;
const heading = (name: string) => screen.findByRole("heading", { name });
const button = (name: string) => screen.findByRole("button", { name });

function open(inBrowser?: CreateFlowState) {
  if (inBrowser) {
    window.localStorage.setItem(
      CREATE_FLOW_ANONYMOUS_KEY,
      JSON.stringify(inBrowser),
    );
  }
  render(
    <CreateFlowLayoutClient>
      <InformationalScreen />
    </CreateFlowLayoutClient>,
  );
}

const logIn = () =>
  vi.mocked(fetchAuthSession).mockResolvedValue({
    user: { id: "u1", email: "maya@example.org" },
  });

describe("the first step with a draft", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_ENABLE_BACKEND_SYNC", "true");
    window.localStorage.clear();
    window.sessionStorage.clear();
    nav.router.push.mockReset();
    nav.router.replace.mockReset();
    vi.mocked(fetchAuthSession).mockReset().mockResolvedValue({ user: null });
    vi.mocked(loadServerDraft)
      .mockReset()
      .mockResolvedValue({ ok: true, draft: null });
    vi.mocked(deleteServerDraft)
      .mockReset()
      .mockResolvedValue(undefined as never);
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllEnvs();
    window.localStorage.clear();
  });

  it("shows a guest's draft and continues on the step it was left on", async () => {
    open(draft);
    expect(await heading("Oak Court")).toBeInTheDocument();
    expect(screen.getByText(copy.draftInBrowser)).toBeInTheDocument();
    expect(screen.getByText(copy.startNewLine)).toBeInTheDocument();
    expect(screen.queryByText(copy.kitLine)).not.toBeInTheDocument();
    expect(await button("Exit")).toBeInTheDocument();

    await userEvent.click(await button("Continue"));
    expect(nav.router.push).toHaveBeenCalledWith("/create/community-size");
    expect(stored()).toMatchObject(draft);
  });

  it("shows it before the session has answered", async () => {
    vi.mocked(fetchAuthSession).mockReturnValue(new Promise(() => {}));
    open(draft);
    expect(await heading("Oak Court")).toBeInTheDocument();
    await userEvent.click(await button("Continue"));
    expect(nav.router.push).toHaveBeenCalledWith("/create/community-size");
  });

  it("keeps the ordinary title for a draft without a name", async () => {
    open({ communityContext: "We grow food.", currentStep: "community-size" });
    expect(await screen.findByText(copy.draftInBrowser)).toBeInTheDocument();
    expect(await heading(copy.title)).toBeInTheDocument();
  });

  it("starts at the next step when there is no draft", async () => {
    open();
    expect(await heading(copy.title)).toBeInTheDocument();
    expect(screen.getByText(copy.kitLine)).toBeInTheDocument();
    await userEvent.click(await button("Continue"));
    expect(nav.router.push).toHaveBeenCalledWith("/create/community-name");
  });

  it("Keep my draft closes the question and changes nothing", async () => {
    open(draft);
    await userEvent.click(await button(copy.startNew));
    await screen.findByRole("dialog", { name: createRule.title });
    await userEvent.click(await button(keep));

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(await heading("Oak Court")).toBeInTheDocument();
    expect(stored()).toMatchObject(draft);
    expect(nav.router.push).not.toHaveBeenCalled();
  });

  it("deletes the draft only after the second Start a new Rule", async () => {
    open(draft);
    await userEvent.click(await button(copy.startNew));
    const dialog = await screen.findByRole("dialog", {
      name: createRule.title,
    });
    expect(stored()).toMatchObject(draft);
    const proceed = (
      await screen.findAllByRole("button", {
        name: createRule.proceed,
      })
    ).find((node) => dialog.contains(node));
    await userEvent.click(proceed!);

    expect(await heading(copy.title)).toBeInTheDocument();
    expect(stored()).toBeNull();
    expect(screen.queryByText(copy.startNewLine)).not.toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole("main")).toHaveFocus());
    await userEvent.click(await button("Continue"));
    expect(nav.router.push).toHaveBeenCalledWith("/create/community-name");
  });

  it("shows the account's draft, says where it is and deletes that version", async () => {
    logIn();
    vi.mocked(loadServerDraft).mockResolvedValue({
      ok: true,
      draft: accountDraft,
    });
    open();
    expect(await heading("Riverside Food Shelf")).toBeInTheDocument();
    expect(screen.getByText(copy.draftInAccount)).toBeInTheDocument();
    expect(nav.router.replace).not.toHaveBeenCalled();

    await userEvent.click(await button(copy.startNew));
    const dialog = await screen.findByRole("dialog", {
      name: createRule.title,
    });
    expect(deleteServerDraft).not.toHaveBeenCalled();
    const proceed = (
      await screen.findAllByRole("button", {
        name: createRule.proceed,
      })
    ).find((node) => dialog.contains(node));
    await userEvent.click(proceed!);
    await waitFor(() =>
      expect(deleteServerDraft).toHaveBeenCalledWith(revision),
    );
    expect(await heading(copy.title)).toBeInTheDocument();
  });

  it("continues an account draft on its own step", async () => {
    logIn();
    vi.mocked(loadServerDraft).mockResolvedValue({
      ok: true,
      draft: accountDraft,
    });
    open();
    await heading("Riverside Food Shelf");
    await userEvent.click(await button("Continue"));
    expect(nav.router.push).toHaveBeenCalledWith("/create/core-values");
  });

  it("says the browser when the account cannot be read and a copy is here", async () => {
    logIn();
    vi.mocked(loadServerDraft).mockResolvedValue({ ok: false });
    open(draft);
    expect(await heading("Oak Court")).toBeInTheDocument();
    expect(screen.getByText(copy.draftInBrowser)).toBeInTheDocument();
    expect(await button("Continue")).toBeEnabled();
  });

  it("does not go on as if there were no draft when the account cannot be read", async () => {
    logIn();
    vi.mocked(loadServerDraft).mockResolvedValueOnce({ ok: false });
    open();
    const { loadFailedTitle, loadFailedRetry } = messages.create.draftHydration;
    expect(await screen.findByText(loadFailedTitle)).toBeInTheDocument();
    expect(await button("Continue")).toBeDisabled();

    vi.mocked(loadServerDraft).mockResolvedValue({
      ok: true,
      draft: accountDraft,
    });
    await userEvent.click(await button(loadFailedRetry));
    expect(await heading("Riverside Food Shelf")).toBeInTheDocument();
    expect(await button("Continue")).toBeEnabled();
    expect(screen.queryByText(loadFailedTitle)).not.toBeInTheDocument();
  });

  it("asks after a login has saved the draft, and deletes what it saved", async () => {
    logIn();
    setTransferPendingFlag("save-1");
    let finish: (_result: { ok: true; revision: string }) => void = () => {};
    vi.mocked(saveDraftToServer).mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    open(draft);
    await waitFor(() => expect(saveDraftToServer).toHaveBeenCalled());
    await userEvent.click(await button(copy.startNew));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    vi.mocked(loadServerDraft).mockResolvedValue({
      ok: true,
      draft: { ...draft, serverDraftRevision: revision },
    });
    finish({ ok: true, revision });
    const dialog = await screen.findByRole("dialog", {
      name: createRule.title,
    });
    const proceed = (
      await screen.findAllByRole("button", {
        name: createRule.proceed,
      })
    ).find((node) => dialog.contains(node));
    await userEvent.click(proceed!);

    expect(await heading(copy.title)).toBeInTheDocument();
    expect(deleteServerDraft).toHaveBeenCalledWith(revision);
    expect(stored()).toBeNull();
  });

  it("does not delete an account draft it could not read", async () => {
    logIn();
    open(draft);
    await heading("Oak Court");
    vi.mocked(loadServerDraft).mockResolvedValue({ ok: false });
    await userEvent.click(await button(copy.startNew));
    const dialog = await screen.findByRole("dialog", {
      name: createRule.title,
    });
    const proceed = (
      await screen.findAllByRole("button", {
        name: createRule.proceed,
      })
    ).find((node) => dialog.contains(node));
    await userEvent.click(proceed!);

    expect(
      await screen.findByText(messages.create.draftHydration.loadFailedTitle),
    ).toBeInTheDocument();
    expect(await button("Continue")).toBeDisabled();
    expect(deleteServerDraft).not.toHaveBeenCalled();
  });
});
