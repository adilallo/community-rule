import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import CreateRuleButton from "../../app/components/buttons/CreateRuleButton";
import { CREATE_FLOW_ANONYMOUS_KEY } from "../../app/(app)/create/utils/anonymousDraftStorage";
import { deleteServerDraft, loadServerDraft } from "../../lib/create/api";
import {
  renderWithProviders as render,
  screen,
  waitFor,
} from "../utils/test-utils";

const push = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => ({ push, replace: vi.fn(), prefetch: vi.fn() }),
}));

vi.mock("../../lib/create/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../lib/create/api")>()),
  loadServerDraft: vi.fn(),
  deleteServerDraft: vi.fn(),
}));

const question = "Delete your draft and start a new Rule?";
const stored = () => window.localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY);

describe("CreateRuleButton", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_ENABLE_BACKEND_SYNC", "true");
    window.localStorage.clear();
    window.sessionStorage.clear();
    push.mockReset();
    vi.mocked(loadServerDraft).mockReset().mockResolvedValue({
      ok: true,
      draft: null,
    });
    vi.mocked(deleteServerDraft).mockReset().mockResolvedValue(undefined as never);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    window.localStorage.clear();
  });

  const press = async () => {
    const user = userEvent.setup();
    render(<CreateRuleButton>Create rule</CreateRuleButton>);
    await user.click(screen.getByRole("link", { name: "Create rule" }));
    return user;
  };

  it("opens the first step at once when there is no draft", async () => {
    await press();
    await waitFor(() =>
      expect(push).toHaveBeenCalledWith("/create/informational"),
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(deleteServerDraft).not.toHaveBeenCalled();
  });

  it("Keep my draft closes the question and changes nothing", async () => {
    window.localStorage.setItem(
      CREATE_FLOW_ANONYMOUS_KEY,
      JSON.stringify({ title: "Oak Court" }),
    );
    const user = await press();
    await screen.findByRole("dialog", { name: question });
    await user.click(screen.getByRole("button", { name: "Keep my draft" }));

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(stored()).toBe(JSON.stringify({ title: "Oak Court" }));
    expect(push).not.toHaveBeenCalled();
  });

  it("deletes the browser's draft only after Start a new Rule", async () => {
    window.localStorage.setItem(
      CREATE_FLOW_ANONYMOUS_KEY,
      JSON.stringify({ title: "Oak Court", currentStep: "community-size" }),
    );
    const user = await press();
    await screen.findByRole("dialog", { name: question });
    expect(stored()).not.toBeNull();
    await user.click(screen.getByRole("button", { name: "Start a new Rule" }));

    await waitFor(() =>
      expect(push).toHaveBeenCalledWith("/create/informational"),
    );
    expect(stored()).toBeNull();
  });

  it("deletes the account's draft in the version it asked about", async () => {
    vi.mocked(loadServerDraft).mockResolvedValue({
      ok: true,
      draft: {
        title: "Oak Court",
        serverDraftRevision: "2026-12-01T00:00:00.000Z",
      },
    });
    const user = await press();
    await screen.findByRole("dialog", { name: question });
    expect(deleteServerDraft).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Start a new Rule" }));

    await waitFor(() =>
      expect(deleteServerDraft).toHaveBeenCalledWith(
        "2026-12-01T00:00:00.000Z",
      ),
    );
  });

  it("does not delete an account draft it could not read", async () => {
    vi.mocked(loadServerDraft).mockResolvedValue({ ok: false });
    await press();
    await waitFor(() => expect(push).toHaveBeenCalled());
    expect(deleteServerDraft).not.toHaveBeenCalled();
  });
});
