import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import { PublishedStakeholdersManagePanel } from "../../app/(app)/create/screens/select/PublishedStakeholdersManagePanel";
import {
  addRuleStakeholder,
  deleteRuleStakeholder,
  fetchRuleStakeholders,
  resendRuleStakeholderInvite,
  type RuleStakeholderListItem,
} from "../../lib/create/api";
import {
  cleanup,
  renderWithProviders as render,
  screen,
  waitFor,
} from "../utils/test-utils";

vi.mock("../../lib/create/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../lib/create/api")>();
  return {
    ...actual,
    addRuleStakeholder: vi.fn(),
    deleteRuleStakeholder: vi.fn(),
    fetchRuleStakeholders: vi.fn(),
    resendRuleStakeholderInvite: vi.fn(),
  };
});

const READER_LIMIT =
  "You can invite up to 300 people to a Rule. Ask an organizer if your community needs more.";
const DAILY_LIMIT =
  "You can send up to 300 invitations a day. Ask an organizer if your community needs more.";

const row = (id: string, email: string): RuleStakeholderListItem => ({
  id,
  email,
  status: "pending",
  invitedAt: "2026-12-01T00:00:00.000Z",
  acceptedAt: null,
});
const rosa = row("s1", "rosa@example.org");
const dev = row("s2", "dev@example.org");

async function openPanel() {
  render(<PublishedStakeholdersManagePanel ruleId="rule-1" />);
  await screen.findByText("rosa@example.org");
}

async function add(email: string) {
  await userEvent.type(screen.getByLabelText("Add people by email"), email);
  await userEvent.click(screen.getByRole("button", { name: "Add" }));
}

describe("People list of a finished Rule", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(fetchRuleStakeholders).mockResolvedValue([rosa, dev]);
  });
  afterEach(cleanup);

  it("shows the reader limit in the field", async () => {
    vi.mocked(addRuleStakeholder).mockResolvedValue({
      ok: false,
      status: 400,
      error: READER_LIMIT,
    });
    await openPanel();
    await add("ana@example.org");
    expect(await screen.findByText(READER_LIMIT)).toBeInTheDocument();
  });

  it("says an address is already on the list", async () => {
    vi.mocked(addRuleStakeholder).mockResolvedValue({
      ok: false,
      status: 409,
      error: "Conflict",
    });
    await openPanel();
    await add("rosa@example.org");
    expect(
      await screen.findByText("That email is already on the list."),
    ).toBeInTheDocument();
  });

  it("shows the daily limit's own words on a resend", async () => {
    vi.mocked(resendRuleStakeholderInvite).mockResolvedValue({
      ok: false,
      status: 429,
      error: DAILY_LIMIT,
    });
    await openPanel();
    await userEvent.click(
      screen.getByRole("button", {
        name: "Resend invitation to rosa@example.org",
      }),
    );
    expect(await screen.findByText(DAILY_LIMIT)).toBeInTheDocument();
  });

  it("says how long to wait after a short limit", async () => {
    vi.mocked(resendRuleStakeholderInvite).mockResolvedValue({
      ok: false,
      status: 429,
      error: "Too many requests",
      retryAfterMs: 4200,
    });
    await openPanel();
    await userEvent.click(
      screen.getByRole("button", {
        name: "Resend invitation to rosa@example.org",
      }),
    );
    expect(
      await screen.findByText("Too many requests. Try again in 5 seconds."),
    ).toBeInTheDocument();
  });

  it("shows no server words when a request fails", async () => {
    vi.mocked(addRuleStakeholder).mockResolvedValue({
      ok: false,
      status: 500,
      error: "Database unavailable",
    });
    await openPanel();
    await add("ana@example.org");
    expect(
      await screen.findByText("Something went wrong. Try again."),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Database unavailable/)).not.toBeInTheDocument();
  });

  it("moves focus to the next Remove, then to the field", async () => {
    vi.mocked(deleteRuleStakeholder).mockResolvedValue({ ok: true });
    await openPanel();

    vi.mocked(fetchRuleStakeholders).mockResolvedValue([dev]);
    await userEvent.click(
      screen.getByRole("button", { name: "Remove rosa@example.org" }),
    );
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Remove dev@example.org" }),
      ).toHaveFocus(),
    );

    vi.mocked(fetchRuleStakeholders).mockResolvedValue([]);
    await userEvent.click(
      screen.getByRole("button", { name: "Remove dev@example.org" }),
    );
    await waitFor(() =>
      expect(screen.getByLabelText("Add people by email")).toHaveFocus(),
    );
  });
});
