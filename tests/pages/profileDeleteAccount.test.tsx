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
import { ownCopy } from "../../lib/create/draftAccount";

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
  deleteShownDraft: vi.fn(),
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

const refused = { ok: false, error: "nope", reason: "refused" };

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
    let resolveDelete: (value: typeof refused) => void = () => {};
    deleteAccount.mockImplementationOnce(
      () =>
        new Promise<typeof refused>((resolve) => {
          resolveDelete = resolve;
        }),
    );
    render(<ProfilePageClient />);

    const { user } = await confirmDeleteAccount();
    await user.click(
      screen.getByRole("button", { name: messages.modals.deleteAccount.cancel }),
    );
    resolveDelete(refused);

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

describe("Profile delete account, without a certain yes", () => {
  const copy = messages.modals.deleteAccount;
  const {
    deleteAccount: openName,
    deleteAccountFailed: failedText,
    deleteAccountOther: otherText,
    deleteAccountUnconfirmed: unconfirmedText,
  } = messages.pages.profile;
  const unconfirmed = { ok: false, error: "offline", reason: "unconfirmed" };
  const another = { ok: false, error: "conflict", reason: "anotherAccount" };
  const danisRule = {
    id: "rule-1",
    title: "Seed Library",
    role: "owner",
    summary: null,
    createdAt: "2026-10-01T00:00:00.000Z",
    updatedAt: "2026-11-01T00:00:00.000Z",
  };
  const mayasRule = { ...danisRule, id: "rule-9", title: "Tool Shed" };

  afterEach(() => {
    localStorage.clear();
    takeAccountDeletedMessage();
  });

  /** Everything this browser keeps for Dani, word for word. */
  const kept = () => ({
    words: localStorage.getItem("create-flow-kept-values" + ownCopy("user-1")),
    draft: localStorage.getItem("create-flow-anonymous" + ownCopy("user-1")),
    copies: readCopiedRuleIds(),
  });

  /** The answer comes when the test gives it. */
  async function pressDelete() {
    signedInProfile();
    fetchMyPublishedRules.mockResolvedValue([danisRule]);
    noteCopiedRuleId("r1");
    keepWordsOnCards();
    localStorage.setItem("create-flow-anonymous", '{"title":"Mill Lane"}');
    let give: (_value: unknown) => void = () => {};
    deleteAccount.mockImplementation(
      () =>
        new Promise((resolve) => {
          give = resolve;
        }),
    );
    render(<ProfilePageClient />);
    await screen.findByText("Seed Library");
    const before = kept();
    expect(before.words).toContain("We show up.");
    const pressed = await confirmDeleteAccount();
    expect(deleteAccount).toHaveBeenCalledWith("user-1");
    return {
      ...pressed,
      button: within(pressed.dialog).getByRole("button", {
        name: copy.confirm,
      }),
      answer: (value: unknown) => act(async () => give(value)),
      expectNothingCleared() {
        expect(kept()).toEqual(before);
        expect(testRouter.push).not.toHaveBeenCalled();
        expect(takeAccountDeletedMessage()).toBe(false);
      },
    };
  }

  test.each([
    ["is refused", refused, failedText],
    ["has no certain answer", unconfirmed, unconfirmedText],
  ])(
    "clears nothing when the deletion %s, and the button works again",
    async (_what, res, words) => {
      const { user, dialog, button, answer, expectNothingCleared } =
        await pressDelete();
      await answer(res);
      expect(dialog).toHaveTextContent(words);
      expectNothingCleared();
      expect(readLastProfileVisit("user-1")).not.toBeNull();
      expect(fetchAuthSession).toHaveBeenCalledTimes(1);

      await user.click(button);
      expect(deleteAccount).toHaveBeenCalledTimes(2);
      await answer({ ok: true });
      expect(testRouter.push).toHaveBeenCalledWith("/");
    },
  );

  test("does not say the account is there when an earlier press may have deleted it", async () => {
    const { user, dialog, button, answer, expectNothingCleared } =
      await pressDelete();
    await answer(unconfirmed);
    await user.click(button);
    await answer(refused);
    expect(dialog).toHaveTextContent(unconfirmedText);
    expect(dialog).not.toHaveTextContent(failedText);
    expectNothingCleared();
  });

  test("shows the account that is logged in when it is another one", async () => {
    const { user, dialog, answer, expectNothingCleared } = await pressDelete();
    fetchAuthSession.mockResolvedValue({
      user: { id: "user-2", email: "maya@example.com" },
    });
    fetchMyPublishedRules.mockResolvedValue([mayasRule]);
    await answer(another);

    expect(await screen.findByText("Tool Shed")).toBeInTheDocument();
    expect(await screen.findByText(otherText)).toBeInTheDocument();
    expect(screen.queryByText("Seed Library")).not.toBeInTheDocument();
    expect(dialog).not.toBeInTheDocument();
    expectNothingCleared();

    // Deleting this one takes a new tick, and names it.
    await user.click(screen.getByRole("button", { name: openName }));
    const next = within(screen.getByRole("dialog", { name: copy.title }));
    const confirm = next.getByRole("button", { name: copy.confirm });
    expect(confirm).toBeDisabled();
    await user.click(next.getByRole("checkbox"));
    await user.click(confirm);
    expect(deleteAccount).toHaveBeenLastCalledWith("user-2");
  });

  test("says to try again when the same account is back", async () => {
    const { answer, expectNothingCleared } = await pressDelete();
    await answer(another);
    expect(
      await screen.findByText(messages.pages.profile.actionError),
    ).toBeInTheDocument();
    expect(await screen.findByText("Seed Library")).toBeInTheDocument();
    expect(screen.queryByText(otherText)).not.toBeInTheDocument();
    expectNothingCleared();
  });

  test("shows neither account while it cannot be read which one is logged in", async () => {
    const { answer, expectNothingCleared } = await pressDelete();
    fetchAuthSession.mockResolvedValue({ user: null, failed: true });
    await answer(another);
    expect(
      await screen.findByText(messages.pages.profile.profileLoadFailedTitle),
    ).toBeInTheDocument();
    expect(screen.queryByText(otherText)).not.toBeInTheDocument();
    expect(screen.queryByText("Seed Library")).not.toBeInTheDocument();
    expectNothingCleared();
  });

  test("says on the page that it is not sure when the dialog was closed", async () => {
    const { user, answer, expectNothingCleared } = await pressDelete();
    await user.click(screen.getByRole("button", { name: copy.cancel }));
    await answer(unconfirmed);
    expect(screen.getByRole("alert")).toHaveTextContent(unconfirmedText);
    expectNothingCleared();
  });

  test("sends one deletion, however often it is pressed and the dialog reopened", async () => {
    const { user, button, answer } = await pressDelete();
    expect(button).toHaveAttribute("aria-busy", "true");
    await user.dblClick(button);
    await user.click(screen.getByRole("button", { name: copy.cancel }));

    await user.click(screen.getByRole("button", { name: openName }));
    const again = screen.getByRole("dialog", { name: copy.title });
    const running = await within(again).findByRole("button", {
      name: messages.common.buttons.deleting,
    });
    await user.click(running);
    expect(deleteAccount).toHaveBeenCalledTimes(1);

    await answer(unconfirmed);
    expect(again).toHaveTextContent(unconfirmedText);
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
