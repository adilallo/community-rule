import { afterEach, describe, expect, test, vi } from "vitest";
import { act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  cleanup,
  renderWithProviders as render,
  screen,
  waitFor,
  within,
} from "../utils/test-utils";
import {
  keepWordsOf,
  keepWordsSavedFor,
  ownersOfKeptWords,
} from "../utils/keptWords";
import ProfilePageClient from "../../app/(app)/profile/ProfilePageClient";
import { readLastProfileVisit } from "../../app/(app)/profile/utils/profileGreeting";
import {
  noteCopiedRuleId,
  readCopiedRuleIds,
} from "../../lib/create/copiedRuleIds";
import { takeAccountDeletedMessage } from "../../lib/accountDeletedMessage";
import {
  createFlowStateFromPublishedRule,
  createFlowStateOpenedWithTodaysWords,
} from "../../lib/create/publishedDocumentToCreateFlowState";
import type { CreateFlowState } from "../../app/(app)/create/types";
import { finishedRule, olderDecisionsRule } from "../fixtures/olderFinishedRule";
import { testRouter } from "../mocks/navigation";
import messages from "../../messages/en/index";

const fetchAuthSession = vi.hoisted(() => vi.fn());
const fetchMyPublishedRules = vi.hoisted(() => vi.fn());
const fetchServerDraftForProfile = vi.hoisted(() => vi.fn());
const deleteAccount = vi.hoisted(() => vi.fn());
const duplicatePublishedRule = vi.hoisted(() => vi.fn());
const loadPublishedRuleDetail = vi.hoisted(() => vi.fn());
const downloadStoredRuleAsMarkdown = vi.hoisted(() => vi.fn());

vi.mock("../../lib/create/api", () => ({
  deleteAccount,
  deletePublishedRule: vi.fn(),
  deleteServerDraft: vi.fn(),
  duplicatePublishedRule,
  fetchAuthSession,
  fetchMyPublishedRules,
  fetchPublishedRuleDetail: vi.fn(),
  fetchServerDraftForProfile,
  logout: vi.fn(),
  loadPublishedRuleDetail,
  requestEmailChange: vi.fn(),
  respondToPendingGuestClaims: vi.fn(),
}));

vi.mock("../../lib/create/ruleExport", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../lib/create/ruleExport")>()),
  downloadStoredRuleAsMarkdown,
}));

afterEach(() => {
  cleanup();
  fetchAuthSession.mockReset();
  fetchMyPublishedRules.mockReset();
  fetchServerDraftForProfile.mockReset();
  deleteAccount.mockReset();
  duplicatePublishedRule.mockReset();
  loadPublishedRuleDetail.mockReset();
  downloadStoredRuleAsMarkdown.mockReset();
  testRouter.push.mockReset();
  testRouter.refresh.mockReset();
});

function signedInProfile() {
  fetchAuthSession.mockResolvedValue({
    user: { id: "user-1", email: "dani@example.com" },
  });
  fetchMyPublishedRules.mockResolvedValue([]);
  fetchServerDraftForProfile.mockResolvedValue({ hasDraft: false });
}

async function confirmDeleteAccount() {
  const user = userEvent.setup();
  await user.click(
    await screen.findByRole("button", {
      name: messages.pages.profile.deleteAccount,
    }),
  );
  const dialog = await screen.findByRole("dialog", {
    name: messages.modals.deleteAccount.title,
  });
  await user.click(
    within(dialog).getByRole("checkbox", {
      name: messages.modals.deleteAccount.confirmLabel,
    }),
  );
  await user.click(
    within(dialog).getByRole("button", {
      name: messages.modals.deleteAccount.confirm,
    }),
  );
  return { user, dialog };
}

function keepWordsOnCards() {
  keepWordsOf("r1", undefined);
  keepWordsSavedFor("user-1");
}

describe("Profile delete account", () => {
  afterEach(() => localStorage.clear());

  test("still signs out when delete succeeds after the dialog is closed", async () => {
    signedInProfile();
    keepWordsOnCards();
    let resolveDelete: (value: { ok: true }) => void = () => {};
    deleteAccount.mockImplementationOnce(
      () =>
        new Promise<{ ok: true }>((resolve) => {
          resolveDelete = resolve;
        }),
    );
    render(<ProfilePageClient />);

    const { user, dialog } = await confirmDeleteAccount();
    await user.click(
      screen.getByRole("button", { name: messages.modals.deleteAccount.cancel }),
    );
    expect(dialog).not.toBeInTheDocument();

    resolveDelete({ ok: true });
    await waitFor(() => {
      expect(testRouter.push).toHaveBeenCalledWith("/");
    });
    expect(testRouter.refresh).toHaveBeenCalled();
    expect(
      await screen.findByText(messages.pages.profile.signInPrompt),
    ).toBeInTheDocument();
    expect(ownersOfKeptWords()).toEqual([]);
  });

  test("leaves the message for Home and forgets the last visit, copies and kept words", async () => {
    signedInProfile();
    noteCopiedRuleId("r1");
    keepWordsOnCards();
    deleteAccount.mockResolvedValueOnce({ ok: true });
    render(<ProfilePageClient />);

    await confirmDeleteAccount();
    await waitFor(() => {
      expect(testRouter.push).toHaveBeenCalledWith("/");
    });
    expect(readLastProfileVisit("user-1")).toBeNull();
    expect(readCopiedRuleIds()).toEqual([]);
    expect(ownersOfKeptWords()).toEqual([]);
    expect(takeAccountDeletedMessage()).toBe(true);
  });

  test("does not show a failed-delete message after the dialog was dismissed", async () => {
    signedInProfile();
    keepWordsOnCards();
    let resolveDelete: (value: { ok: false; error: string }) => void = () => {};
    deleteAccount.mockImplementationOnce(
      () =>
        new Promise<{ ok: false; error: string }>((resolve) => {
          resolveDelete = resolve;
        }),
    );
    render(<ProfilePageClient />);

    const { user } = await confirmDeleteAccount();
    await user.click(
      screen.getByRole("button", { name: messages.modals.deleteAccount.cancel }),
    );
    resolveDelete({ ok: false, error: "nope" });

    await waitFor(() => {
      expect(deleteAccount).toHaveBeenCalledTimes(1);
    });
    expect(testRouter.push).not.toHaveBeenCalled();
    expect(takeAccountDeletedMessage()).toBe(false);
    expect(
      screen.queryByText(messages.pages.profile.deleteAccountFailed),
    ).not.toBeInTheDocument();
    expect(ownersOfKeptWords()).toHaveLength(3);
  });
});

describe("Profile delete account, the export list", () => {
  const copy = messages.modals.deleteAccount;
  const owned = [
    { id: "rule-1", title: "Seed Library", role: "owner" },
    { id: "rule-2", title: "Tool Shed", role: "owner" },
  ].map((rule) => ({
    ...rule,
    summary: null,
    createdAt: "2026-10-01T00:00:00.000Z",
    updatedAt: "2026-11-01T00:00:00.000Z",
  }));
  const draft = {
    hasDraft: true,
    updatedAt: "2026-11-02T00:00:00.000Z",
    state: { title: "Mill Lane" },
  };
  const everyExport = ["Mill Lane", "Seed Library", "Tool Shed"].flatMap(
    (title) =>
      [copy.exportPdfNamed, copy.exportMarkdownNamed].map((name) =>
        name.replace("{{title}}", title),
      ),
  );

  function profileWithRules() {
    signedInProfile();
    fetchMyPublishedRules.mockResolvedValue(owned);
    fetchServerDraftForProfile.mockResolvedValue(draft);
  }

  /** The box is ticked, so only the list can keep the button off. */
  async function openAndTick() {
    const user = userEvent.setup();
    await user.click(
      await screen.findByRole("button", {
        name: messages.pages.profile.deleteAccount,
      }),
    );
    const dialog = await screen.findByRole("dialog", { name: copy.title });
    await user.click(within(dialog).getByRole("checkbox"));
    return {
      user,
      dialog,
      confirm: within(dialog).getByRole("button", { name: copy.confirm }),
    };
  }

  async function expectFullList(dialog: HTMLElement, confirm: HTMLElement) {
    await waitFor(() => expect(confirm).toBeEnabled());
    for (const name of everyExport) {
      expect(within(dialog).getByRole("button", { name })).toBeEnabled();
    }
    expect(within(dialog).queryByText(copy.listFailed)).toBeNull();
    expect(within(dialog).queryByText(copy.listLoading)).toBeNull();
  }

  test.each([
    ["the Rules", fetchMyPublishedRules, owned],
    ["the draft", fetchServerDraftForProfile, draft],
  ])("waits while %s are still loading", async (_name, read, answer) => {
    profileWithRules();
    let finish: (value: unknown) => void = () => {};
    read.mockReturnValueOnce(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    render(<ProfilePageClient />);

    const { user, dialog, confirm } = await openAndTick();
    expect(within(dialog).getByText(copy.listLoading)).toBeInTheDocument();
    expect(confirm).toBeDisabled();
    await user.click(confirm);
    expect(deleteAccount).not.toHaveBeenCalled();

    finish(answer);
    await expectFullList(dialog, confirm);
  });

  test.each([
    ["the Rules", fetchMyPublishedRules],
    ["the draft", fetchServerDraftForProfile],
  ])(
    "stays off when %s could not be read, until a retry brings every export back",
    async (_name, read) => {
      profileWithRules();
      read.mockResolvedValueOnce(null);
      render(<ProfilePageClient />);

      const { user, dialog, confirm } = await openAndTick();
      await within(dialog).findByText(copy.listFailed);
      expect(confirm).toBeDisabled();

      read.mockResolvedValueOnce(null);
      await user.click(
        within(dialog).getByRole("button", { name: copy.listRetry }),
      );
      await waitFor(() => expect(read).toHaveBeenCalledTimes(2));
      const again = await within(dialog).findByRole("button", {
        name: copy.listRetry,
      });
      expect(confirm).toBeDisabled();
      expect(dialog).toContainElement(document.activeElement as HTMLElement);

      await user.click(again);
      await expectFullList(dialog, confirm);
      expect(dialog).toContainElement(document.activeElement as HTMLElement);
      expect(deleteAccount).not.toHaveBeenCalled();
    },
  );

  test.each([
    ["the Rules", () => fetchMyPublishedRules.mockResolvedValueOnce(null)],
    ["the draft", () => fetchServerDraftForProfile.mockResolvedValueOnce(null)],
    [
      "the session",
      () => fetchAuthSession.mockResolvedValueOnce({ user: null, failed: true }),
    ],
  ])(
    "does not count what was shown before when %s fail on a later load",
    async (_name, failOnce) => {
      profileWithRules();
      duplicatePublishedRule.mockResolvedValue({ ok: true, id: "rule-3" });
      render(<ProfilePageClient />);
      await screen.findByText("Seed Library");

      failOnce();
      const user = userEvent.setup();
      await user.click(
        screen.getAllByRole("button", {
          name: new RegExp(messages.pages.profile.duplicate, "i"),
        })[0],
      );
      await waitFor(() => expect(fetchAuthSession).toHaveBeenCalledTimes(2));

      const { dialog, confirm } = await openAndTick();
      await within(dialog).findByText(copy.listFailed);
      expect(
        within(dialog).getByRole("button", { name: "PDF of Seed Library" }),
      ).toBeEnabled();
      expect(confirm).toBeDisabled();

      await user.click(
        within(dialog).getByRole("button", { name: copy.listRetry }),
      );
      await expectFullList(dialog, confirm);
    },
  );

  test("an older load that answers late does not count for a newer one", async () => {
    profileWithRules();
    duplicatePublishedRule.mockResolvedValue({ ok: true, id: "rule-3" });
    render(<ProfilePageClient />);
    await screen.findByText("Seed Library");

    let finishFirst: (value: unknown) => void = () => {};
    fetchMyPublishedRules
      .mockReturnValueOnce(
        new Promise((resolve) => {
          finishFirst = resolve;
        }),
      )
      .mockResolvedValueOnce(null);
    const user = userEvent.setup();
    for (const reads of [2, 3]) {
      await user.click(
        screen.getAllByRole("button", {
          name: new RegExp(messages.pages.profile.duplicate, "i"),
        })[0],
      );
      await waitFor(() =>
        expect(fetchMyPublishedRules).toHaveBeenCalledTimes(reads),
      );
    }

    const { dialog, confirm } = await openAndTick();
    await within(dialog).findByText(copy.listFailed);
    await act(async () => finishFirst([owned[0]]));
    expect(within(dialog).getByText(copy.listFailed)).toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", { name: "PDF of Tool Shed" }),
    ).toBeInTheDocument();
    expect(confirm).toBeDisabled();
  });
});

describe("Profile delete account, a draft that changes a dated Rule", () => {
  const older = olderDecisionsRule(0);
  const draftState = createFlowStateOpenedWithTodaysWords(
    older,
  ) as CreateFlowState;
  const storedWords = finishedRule(
    createFlowStateFromPublishedRule(older) as CreateFlowState,
  ).document;

  async function downloadDraft() {
    signedInProfile();
    fetchServerDraftForProfile.mockResolvedValue({
      hasDraft: true,
      updatedAt: "2026-11-02T00:00:00.000Z",
      state: draftState,
    });
    render(<ProfilePageClient />);
    const user = userEvent.setup();
    await user.click(
      await screen.findByRole("button", {
        name: messages.pages.profile.deleteAccount,
      }),
    );
    const dialog = await screen.findByRole("dialog", {
      name: messages.modals.deleteAccount.title,
    });
    const press = () =>
      user.click(
        within(dialog).getByRole("button", {
          name: messages.modals.deleteAccount.exportMarkdownNamed.replace(
            "{{title}}",
            older.title,
          ),
        }),
      );
    await press();
    return { dialog, press };
  }

  const downloaded = () =>
    JSON.parse(
      JSON.stringify(downloadStoredRuleAsMarkdown.mock.lastCall?.[0].document),
    );

  test("prints the Rule's own words, and nothing while they cannot be read", async () => {
    loadPublishedRuleDetail.mockResolvedValueOnce({
      ok: false,
      reason: "failed",
    });
    const { dialog, press } = await downloadDraft();
    await within(dialog).findByText(messages.pages.profile.actionError);
    expect(downloadStoredRuleAsMarkdown).not.toHaveBeenCalled();

    loadPublishedRuleDetail.mockResolvedValueOnce({
      ok: true,
      detail: { rule: older, viewerIsOwner: true },
    });
    await press();
    await waitFor(() =>
      expect(downloadStoredRuleAsMarkdown).toHaveBeenCalledTimes(1),
    );
    expect(downloaded()).toEqual(storedWords);
  });

  test("still downloads the draft when its Rule is gone", async () => {
    loadPublishedRuleDetail.mockResolvedValue({
      ok: false,
      reason: "notFound",
    });
    await downloadDraft();
    await waitFor(() =>
      expect(downloadStoredRuleAsMarkdown).toHaveBeenCalledTimes(1),
    );
    expect(downloaded()).toEqual(finishedRule(draftState).document);
  });
});
