import { fireEvent } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import {
  cleanup,
  renderWithProviders as render,
  screen,
  waitFor,
  within,
} from "../utils/test-utils";
import ProfilePageClient from "../../app/(app)/profile/ProfilePageClient";
import {
  readAnonymousCreateFlowState,
  writeAnonymousCreateFlowState,
} from "../../app/(app)/create/utils/anonymousDraftStorage";
import { testRouter } from "../mocks/navigation";
import messages from "../../messages/en/index";

const duplicatePublishedRule = vi.hoisted(() => vi.fn());
const downloadStoredRuleAsPdf = vi.hoisted(() => vi.fn());

const rule = {
  id: "rule-1",
  title: "Garden Norms",
  summary: null,
  createdAt: "2026-11-01T00:00:00.000Z",
  updatedAt: "2026-11-01T00:00:00.000Z",
  role: "owner",
  logoUrl: null,
  surfaceColor: null,
};

const named = (template: string) => template.replace("{{title}}", rule.title);

vi.mock("../../lib/create/api", () => ({
  deleteAccount: vi.fn(),
  deletePublishedRule: vi.fn(),
  deleteServerDraft: vi.fn(),
  duplicatePublishedRule,
  fetchAuthSession: async () => ({
    user: { id: "user-1", email: "dani@example.com" },
  }),
  fetchMyPublishedRules: async () => [rule],
  fetchPublishedRuleDetail: async () => ({
    rule: { ...rule, document: { sections: [] } },
    viewerIsOwner: true,
  }),
  fetchServerDraftForProfile: async () => ({ hasDraft: false }),
  logout: vi.fn(),
  requestEmailChange: vi.fn(),
  respondToPendingGuestClaims: vi.fn(),
}));

vi.mock("../../lib/create/ruleExport", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../lib/create/ruleExport")>()),
  downloadStoredRuleAsPdf,
}));

beforeEach(() => {
  duplicatePublishedRule.mockReset();
  downloadStoredRuleAsPdf.mockReset();
  testRouter.push.mockReset();
  localStorage.clear();
});

afterEach(cleanup);

describe("Profile Rule actions", () => {
  test("a double tap on Duplicate makes one copy, and a later press makes another", async () => {
    let finish: (_value: unknown) => void = () => {};
    duplicatePublishedRule.mockImplementationOnce(
      () => new Promise((resolve) => (finish = resolve)),
    );
    render(<ProfilePageClient />);
    const duplicate = await screen.findByRole("button", {
      name: named(messages.pages.profile.duplicateNamed),
    });

    fireEvent.click(duplicate);
    fireEvent.click(duplicate);
    expect(duplicatePublishedRule).toHaveBeenCalledTimes(1);

    finish({ ok: false, status: 500, error: "" });
    await screen.findByText(messages.pages.profile.actionError);

    duplicatePublishedRule.mockResolvedValue({ ok: true, id: "2", title: "" });
    fireEvent.click(duplicate);
    expect(duplicatePublishedRule).toHaveBeenCalledTimes(2);
    await waitFor(() =>
      expect(
        screen.queryByText(messages.pages.profile.actionError),
      ).not.toBeInTheDocument(),
    );
  });

  test("Invite your members asks before it takes the place of another draft", async () => {
    const draft = {
      title: "Seed Library",
      communityContext: "We lend seeds.",
    };
    writeAnonymousCreateFlowState(draft);
    render(<ProfilePageClient />);
    const { topNav } = messages.create;
    const invite = await screen.findByRole("button", {
      name: named(messages.pages.profile.inviteMembersNamed),
    });

    fireEvent.click(invite);
    const question = await screen.findByRole("dialog", {
      name: topNav.editReplaceDraftTitle,
    });
    expect(
      within(question).getByText(topNav.inviteReplaceDraftDescription),
    ).toBeInTheDocument();
    fireEvent.click(
      within(question).getByRole("button", {
        name: topNav.editReplaceDraftCancel,
      }),
    );
    await waitFor(() => expect(question).not.toBeInTheDocument());
    expect(readAnonymousCreateFlowState()).toMatchObject(draft);
    expect(testRouter.push).not.toHaveBeenCalled();

    fireEvent.click(invite);
    fireEvent.click(
      await screen.findByRole("button", {
        name: topNav.inviteReplaceDraftProceed,
      }),
    );
    await waitFor(() => expect(testRouter.push).toHaveBeenCalledTimes(1));
    expect(readAnonymousCreateFlowState()).toMatchObject({
      title: rule.title,
      editingPublishedRuleId: rule.id,
    });
  });

  test("says so when the PDF cannot be made", async () => {
    downloadStoredRuleAsPdf.mockRejectedValue(new Error("no font"));
    render(<ProfilePageClient />);
    fireEvent.click(
      await screen.findByRole("button", {
        name: messages.pages.profile.deleteAccount,
      }),
    );
    const dialog = await screen.findByRole("dialog", {
      name: messages.modals.deleteAccount.title,
    });
    fireEvent.click(
      within(dialog).getByRole("button", {
        name: named(messages.modals.deleteAccount.exportPdfNamed),
      }),
    );
    expect(
      await screen.findByText(messages.pages.profile.actionError),
    ).toBeInTheDocument();
  });
});
