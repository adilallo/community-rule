import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import { useCreateFlow } from "../../app/(app)/create/context/CreateFlowContext";
import { SignedInDraftHydration } from "../../app/(app)/create/SignedInDraftHydration";
import { loadServerDraft } from "../../lib/create/api";
import messages from "../../messages/en/index";
import { renderWithProviders, screen, waitFor } from "../utils/test-utils";
import { testPathname } from "../mocks/navigation";

vi.mock("../../lib/create/api", () => ({ loadServerDraft: vi.fn() }));

const copy = messages.create.draftHydration;
const sessionUser = { id: "user-1", email: "maya@example.org" };

function StateProbe() {
  const { state, markCreateFlowInteraction } = useCreateFlow();
  return (
    <>
      <button type="button" onClick={markCreateFlowInteraction}>
        type
      </button>
      <span data-testid="title">{state.title ?? ""}</span>
    </>
  );
}

function openStep() {
  renderWithProviders(
    <>
      <SignedInDraftHydration sessionUser={sessionUser} sessionResolved />
      <StateProbe />
    </>,
  );
  return userEvent.setup();
}

describe("SignedInDraftHydration", () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    vi.stubEnv("NEXT_PUBLIC_ENABLE_BACKEND_SYNC", "true");
    testPathname.mockReturnValue("/create/community-name");
    vi.mocked(loadServerDraft).mockReset();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    testPathname.mockReset().mockReturnValue("/");
  });

  it("says nothing when the account has no draft", async () => {
    vi.mocked(loadServerDraft).mockResolvedValue({ ok: true, draft: null });
    openStep();
    await waitFor(() => expect(loadServerDraft).toHaveBeenCalled());
    await waitFor(() =>
      expect(screen.queryByRole("alert")).not.toBeInTheDocument(),
    );
  });

  it("says the draft did not load, and loads it on Try again", async () => {
    vi.mocked(loadServerDraft)
      .mockResolvedValueOnce({ ok: false })
      .mockResolvedValueOnce({ ok: true, draft: { title: "Garden Club" } });
    const user = openStep();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      copy.loadFailedTitle,
    );
    await user.click(screen.getByRole("button", { name: copy.loadFailedRetry }));

    await waitFor(() =>
      expect(screen.getByTestId("title")).toHaveTextContent("Garden Club"),
    );
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("does not offer Try again once answers have been added here", async () => {
    vi.mocked(loadServerDraft).mockResolvedValue({ ok: false });
    const user = openStep();
    await screen.findByText(copy.loadFailedTitle);

    await user.click(screen.getByRole("button", { name: "type" }));

    expect(screen.getByText(copy.loadFailedTitle)).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: copy.loadFailedRetry }),
    ).not.toBeInTheDocument();
  });
});
