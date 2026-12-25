import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import CreateFlowLayoutClient from "../../app/(app)/create/CreateFlowLayoutClient";
import { ConfirmStakeholdersScreen } from "../../app/(app)/create/screens/select/ConfirmStakeholdersScreen";
import { CREATE_FLOW_ANONYMOUS_KEY } from "../../app/(app)/create/utils/anonymousDraftStorage";
import type { CreateFlowState } from "../../app/(app)/create/types";
import {
  fetchRuleStakeholders,
  loadServerDraft,
  publishRule,
  saveDraftToServer,
} from "../../lib/create/api";
import { writeLastPublishedRule } from "../../lib/create/lastPublishedRule";
import {
  cleanup,
  renderWithProviders as render,
  screen,
  waitFor,
} from "../utils/test-utils";

const nav = vi.hoisted(() => ({
  pathname: "/create/confirm-stakeholders",
  query: "",
  router: {
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
  },
}));

vi.mock("next/navigation", () => ({
  useRouter: () => nav.router,
  usePathname: () => nav.pathname,
  useSearchParams: () => new URLSearchParams(nav.query),
}));

vi.mock("../../lib/create/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../lib/create/api")>();
  return {
    ...actual,
    fetchAuthSession: vi.fn(async () => ({
      user: { id: "u1", email: "maya@example.org" },
    })),
    fetchRuleStakeholders: vi.fn(async () => []),
    publishRule: vi.fn(),
    loadServerDraft: vi.fn(async () => ({ ok: true, draft: null })),
    saveDraftToServer: vi.fn(async () => ({ ok: true })),
  };
});

const draft: CreateFlowState = {
  title: "Riverside Food Shelf",
  selectedMembershipMethodIds: ["open-admission"],
  stakeholderEmails: ["rosa@example.org"],
};

const finished = {
  id: "rule-1",
  title: "Oak Park Commons",
  summary: "We share the building.",
  document: { sections: [] },
};

const storedDraft = () =>
  JSON.parse(
    window.localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY) ?? "{}",
  ) as CreateFlowState;

function renderInvitePage(more: Partial<CreateFlowState> = {}) {
  window.localStorage.setItem(
    CREATE_FLOW_ANONYMOUS_KEY,
    JSON.stringify({ ...draft, ...more }),
  );
  render(
    <CreateFlowLayoutClient>
      <ConfirmStakeholdersScreen />
    </CreateFlowLayoutClient>,
  );
}

/** A browser without a draft, and an account draft that arrives on `arrive`. */
function renderWaitingForAccountDraft() {
  vi.stubEnv("NEXT_PUBLIC_ENABLE_BACKEND_SYNC", "true");
  let arrive = (_draft: CreateFlowState) => {};
  vi.mocked(loadServerDraft).mockReturnValue(
    new Promise((resolve) => {
      arrive = (value) => resolve({ ok: true, draft: value });
    }),
  );
  render(
    <CreateFlowLayoutClient>
      <ConfirmStakeholdersScreen />
    </CreateFlowLayoutClient>,
  );
  return (value: CreateFlowState) => arrive(value);
}

const suggestBox = () =>
  screen.getByRole("textbox", {
    name: "How people can suggest changes, optional",
  });

async function pressWhenReady(name: string) {
  const button = await screen.findByRole("button", { name });
  await waitFor(() => expect(button).toBeEnabled());
  await userEvent.click(button);
  return button;
}

describe("Invite your members footer", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    nav.pathname = "/create/confirm-stakeholders";
    nav.query = "";
    window.localStorage.clear();
    sessionStorage.clear();
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllEnvs();
  });

  it("keeps the pressed button in focus as Finishing… and turns the rest off", async () => {
    vi.mocked(publishRule).mockReturnValue(new Promise(() => {}));
    renderInvitePage();
    const send = await pressWhenReady("Send invitations");

    await waitFor(() => expect(send).toHaveTextContent("Finishing…"));
    expect(send).toHaveFocus();
    expect(send).toHaveAttribute("aria-busy", "true");
    expect(
      screen.getByRole("button", { name: "Finish without inviting" }),
    ).toBeDisabled();
    expect(screen.getByRole("button", { name: "Back" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Add" })).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Remove rosa@example.org" }),
    ).toBeDisabled();
    expect(
      screen
        .getAllByRole("status")
        .some((node) => node.textContent === "Finishing…"),
    ).toBe(true);

    await userEvent.click(send);
    expect(publishRule).toHaveBeenCalledTimes(1);
  });

  it("sends the draft's message with the invitations and not in the Rule", async () => {
    vi.mocked(publishRule).mockReturnValue(new Promise(() => {}));
    renderInvitePage({ inviteMessage: "We meet on Sunday." });
    await pressWhenReady("Send invitations");
    await waitFor(() => expect(publishRule).toHaveBeenCalledTimes(1));
    const sent = vi.mocked(publishRule).mock.calls[0]![0];
    expect(sent.inviteMessage).toBe("We meet on Sunday.");
    expect(JSON.stringify(sent.document)).not.toContain("We meet on Sunday.");
  });

  it("leaves the message out when finishing without inviting", async () => {
    vi.mocked(publishRule).mockReturnValue(new Promise(() => {}));
    renderInvitePage({ inviteMessage: "We meet on Sunday." });
    await pressWhenReady("Finish without inviting");
    await waitFor(() => expect(publishRule).toHaveBeenCalledTimes(1));
    expect(
      JSON.stringify(vi.mocked(publishRule).mock.calls[0]![0]),
    ).not.toContain('"inviteMessage"');
  });

  it("keeps words typed while the account draft is on its way", async () => {
    const arrive = renderWaitingForAccountDraft();
    await userEvent.type(suggestBox(), "Email Maya");
    arrive({ ...draft, howToSuggestChanges: "Come on Sunday" });
    expect(await screen.findByText("rosa@example.org")).toBeInTheDocument();
    expect(suggestBox()).toHaveValue("Email Maya");
  });

  it("marks Finish without inviting when that is the button pressed", async () => {
    vi.mocked(publishRule).mockReturnValue(new Promise(() => {}));
    renderInvitePage();
    const finish = await pressWhenReady("Finish without inviting");

    await waitFor(() => expect(finish).toHaveTextContent("Finishing…"));
    expect(
      screen.getByRole("button", { name: "Send invitations" }),
    ).toBeDisabled();
  });

  it("moves focus to the message each time a finish fails", async () => {
    vi.mocked(publishRule).mockResolvedValue({
      ok: false,
      error: "Database unavailable",
      status: 500,
    } as Awaited<ReturnType<typeof publishRule>>);
    renderInvitePage();

    for (let attempt = 0; attempt < 2; attempt += 1) {
      await pressWhenReady("Send invitations");
      const message = await screen.findByText(
        "Your changes did not save. Check your connection and try again.",
      );
      await waitFor(() =>
        expect(document.activeElement).toContainElement(message),
      );
      expect(document.activeElement).not.toBe(document.body);
    }
    expect(screen.queryByText(/Database unavailable/)).not.toBeInTheDocument();
  });

  it.each(["", "syncDraft=1"])(
    "adds to the account draft's own list once it is here, with the address %j",
    async (query) => {
      nav.query = query;
      const arrive = renderWaitingForAccountDraft();
      await waitFor(() => expect(loadServerDraft).toHaveBeenCalled());
      const field = screen.getByRole("textbox", { name: /Add people/ });
      await userEvent.type(field, "sam@example.org{Enter}");

      expect(field).toHaveValue("sam@example.org");
      expect(screen.getByRole("button", { name: "Add" })).toBeDisabled();
      expect(
        screen.getByRole("button", { name: "Send invitations" }),
      ).toBeDisabled();

      arrive({ ...draft, currentStep: "core-values" });
      expect(await screen.findByText("rosa@example.org")).toBeInTheDocument();
      expect(nav.router.replace).not.toHaveBeenCalledWith(
        "/create/core-values",
      );
      expect(field).toHaveValue("sam@example.org");

      await pressWhenReady("Add");
      expect(screen.getByText("sam@example.org")).toBeInTheDocument();
      expect(screen.getByText("rosa@example.org")).toBeInTheDocument();
    },
  );

  it("goes on to the step an account draft was left on when nothing is typed", async () => {
    const arrive = renderWaitingForAccountDraft();
    await waitFor(() => expect(loadServerDraft).toHaveBeenCalled());
    arrive({ ...draft, currentStep: "core-values" });
    await waitFor(() =>
      expect(nav.router.replace).toHaveBeenCalledWith("/create/core-values"),
    );
  });

  it("saves this browser's draft with its people when an emailed link opens it", async () => {
    vi.stubEnv("NEXT_PUBLIC_ENABLE_BACKEND_SYNC", "true");
    nav.query = "syncDraft=1";
    renderInvitePage();
    await waitFor(() =>
      expect(saveDraftToServer).toHaveBeenCalledWith(
        expect.objectContaining({ stakeholderEmails: ["rosa@example.org"] }),
      ),
    );
    expect(screen.getByText("rosa@example.org")).toBeInTheDocument();
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Send invitations" }),
      ).toBeEnabled(),
    );
  });

  it("drops addresses typed for another draft when Profile opens a finished Rule's invitations", async () => {
    nav.query = "manageStakeholders=1";
    writeLastPublishedRule(finished);
    renderInvitePage();

    await waitFor(() =>
      expect(fetchRuleStakeholders).toHaveBeenCalledWith("rule-1"),
    );
    await waitFor(() => expect(storedDraft().title).toBe("Oak Park Commons"));
    expect(storedDraft().stakeholderEmails ?? []).toEqual([]);
  });

  it("drops addresses that were added but not sent when a finished Rule is edited", async () => {
    nav.pathname = "/create/completed";
    writeLastPublishedRule(finished);
    renderInvitePage();
    await userEvent.click(
      (await screen.findAllByRole("button", { name: /^edit/i }))[0],
    );
    await userEvent.click(
      await screen.findByRole("button", { name: /edit this rule|replace/i }),
    );

    await waitFor(() => expect(storedDraft().title).toBe("Oak Park Commons"));
    expect(storedDraft().stakeholderEmails ?? []).toEqual([]);
  });
});
