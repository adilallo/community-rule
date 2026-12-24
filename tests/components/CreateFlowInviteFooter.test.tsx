import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import CreateFlowLayoutClient from "../../app/(app)/create/CreateFlowLayoutClient";
import { ConfirmStakeholdersScreen } from "../../app/(app)/create/screens/select/ConfirmStakeholdersScreen";
import { CREATE_FLOW_ANONYMOUS_KEY } from "../../app/(app)/create/utils/anonymousDraftStorage";
import type { CreateFlowState } from "../../app/(app)/create/types";
import { fetchRuleStakeholders, publishRule } from "../../lib/create/api";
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

function renderInvitePage() {
  window.localStorage.setItem(CREATE_FLOW_ANONYMOUS_KEY, JSON.stringify(draft));
  render(
    <CreateFlowLayoutClient>
      <ConfirmStakeholdersScreen />
    </CreateFlowLayoutClient>,
  );
}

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
  afterEach(cleanup);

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
