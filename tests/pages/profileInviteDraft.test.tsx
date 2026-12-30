import { beforeEach, describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import {
  renderWithProviders,
  screen,
  waitFor,
  within,
} from "../utils/test-utils";
import messages from "../../messages/en/index";
import ProfilePageClient from "../../app/(app)/profile/ProfilePageClient";
import type { CreateFlowState } from "../../app/(app)/create/types";
import {
  CREATE_FLOW_ANONYMOUS_KEY,
  CREATE_FLOW_TRANSFER_PENDING_KEY,
} from "../../app/(app)/create/utils/anonymousDraftStorage";
import { CORE_VALUE_DETAILS_STORAGE_KEY } from "../../app/(app)/create/utils/coreValueDetailsLocalStorage";
import {
  clearCardWords,
  keepCopy,
  hasCardWordsOf,
} from "../../app/(app)/create/utils/openCardStorage";
import { createFlowStateForEditingPublishedRule } from "../../lib/create/beginEditingPublishedRule";
import { readLastPublishedRule } from "../../lib/create/lastPublishedRule";
import type { MethodCardWorkingCopy } from "../../lib/create/methodCardWorkingCopy";
import { testRouter } from "../mocks/navigation";
import {
  keepWordsOf,
  keepWordsSavedFor,
  ownersOfKeptWords,
} from "../utils/keptWords";
import { draftStorage } from "../../lib/create/draftAccount";

const readStagedLogo = vi.hoisted(() => vi.fn());
vi.mock("../../lib/create/pendingCommunityAvatarUpload", async (original) => ({
  ...(await original<object>()),
  readPendingCommunityAvatarFile: readStagedLogo,
}));

const { invite, keep } = messages.draftQuestion;
const RULE = {
  id: "r1",
  title: "Oak Street Garden",
  summary: "We grow food on a shared lot.",
  createdAt: "2026-12-01T10:00:00.000Z",
  updatedAt: "2026-12-01T10:00:00.000Z",
};
const DOCUMENT = {
  coreValues: [
    { chipId: "care", label: "Care", meaning: "We check in.", signals: "" },
  ],
};
const EDIT = createFlowStateForEditingPublishedRule({
  id: RULE.id,
  title: RULE.title,
  summary: RULE.summary,
  document: DOCUMENT,
});
const OTHER: CreateFlowState = {
  title: "Mill Lane Tenants",
  communityContext: "We share one stairwell.",
  currentStep: "community-size",
};

const CARD_WORDS: MethodCardWorkingCopy = {
  group: "communication",
  cardId: "signal",
  name: "Signal",
  summary: "",
  details: { corePrinciple: "", logisticsAdmin: "", codeOfConduct: "" },
  addedParts: [],
  visitedPartIds: [],
};

let accountReply: () => Response;
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
const accountHas = (payload: CreateFlowState | null) => {
  accountReply = () =>
    json({ draft: payload && { payload, updatedAt: RULE.updatedAt } });
};

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_ENABLE_BACKEND_SYNC", "true");
  localStorage.clear();
  sessionStorage.clear();
  clearCardWords();
  testRouter.push.mockReset();
  readStagedLogo.mockReset().mockResolvedValue(null);
  accountHas(null);
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string) => {
      if (input.startsWith("/api/auth/session")) {
        return json({ user: { id: "u1", email: "ana@example.org" } });
      }
      if (input.startsWith("/api/rules/me")) {
        return json({ rules: [{ ...RULE, role: "owner" }] });
      }
      if (input.startsWith("/api/rules/r1")) {
        return json({
          rule: { ...RULE, document: DOCUMENT },
          viewerIsOwner: true,
        });
      }
      if (input.startsWith("/api/drafts/me")) return accountReply();
      return json({});
    }),
  );
});

const browserDraft = () =>
  JSON.parse(draftStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY) ?? "null");
const putInBrowser = (draft: CreateFlowState) =>
  draftStorage.setItem(CREATE_FLOW_ANONYMOUS_KEY, JSON.stringify(draft));

async function pressInvite() {
  const user = userEvent.setup();
  renderWithProviders(<ProfilePageClient />);
  await user.click(
    await screen.findByRole("button", {
      name: `Invite your members to ${RULE.title}`,
    }),
  );
  return user;
}

const question = () => screen.findByRole("dialog", { name: invite.title });

async function expectInvitesOpen() {
  await waitFor(() =>
    expect(testRouter.push).toHaveBeenCalledWith(
      expect.stringMatching(/^\/create\/confirm-stakeholders\?/),
    ),
  );
  expect(browserDraft()).toEqual(EDIT);
  expect(readLastPublishedRule()?.id).toBe(RULE.id);
}

function expectAccountUntouched() {
  const writes = vi
    .mocked(fetch)
    .mock.calls.filter(([, init]) => (init?.method ?? "GET") !== "GET");
  expect(writes).toEqual([]);
}

describe("Profile: Invite your members with a draft in the browser", () => {
  it("asks, and Keep my draft changes nothing", async () => {
    putInBrowser(OTHER);
    draftStorage.setItem(CREATE_FLOW_TRANSFER_PENDING_KEY, "save-1");
    const user = await pressInvite();

    const dialog = await question();
    expect(within(dialog).getByText(invite.description)).toBeVisible();
    const answers = within(dialog)
      .getAllByRole("button")
      .map((button) => button.textContent)
      .filter((text) => text === keep || text === invite.proceed);
    expect(answers).toEqual([keep, invite.proceed]);
    await user.click(within(dialog).getByRole("button", { name: keep }));

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(testRouter.push).not.toHaveBeenCalled();
    expect(browserDraft()).toEqual(OTHER);
    expect(draftStorage.getItem(CREATE_FLOW_TRANSFER_PENDING_KEY)).toBe(
      "save-1",
    );
    expect(readLastPublishedRule()).toBeNull();
    expectAccountUntouched();
  });

  it("opens the Rule alone once they agree", async () => {
    putInBrowser(OTHER);
    const user = await pressInvite();
    await user.click(
      within(await question()).getByRole("button", { name: invite.proceed }),
    );
    await expectInvitesOpen();
    expectAccountUntouched();
  });

  it("drops the kept words of the draft that ends, and no others", async () => {
    putInBrowser(OTHER);
    keepWordsOf("r1", "r2", undefined);
    keepWordsSavedFor("u1");
    const user = await pressInvite();
    await user.click(
      within(await question()).getByRole("button", { name: invite.proceed }),
    );
    await expectInvitesOpen();
    expect(ownersOfKeptWords()).toEqual(["r1", "r2", "saved for u1"]);
  });

  it("does not ask without a draft", async () => {
    await pressInvite();
    await expectInvitesOpen();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("does not ask when the draft is this Rule, unchanged", async () => {
    putInBrowser(EDIT);
    await pressInvite();
    await expectInvitesOpen();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it.each<[string, CreateFlowState]>([
    ["title", { title: "Oak Street Orchard" }],
    ["logo", { communityAvatarUrl: "/api/uploads/new-logo" }],
    ["invites not sent yet", { stakeholderEmails: ["bo@example.org"] }],
  ])("asks when only the %s of this Rule changed", async (_what, change) => {
    putInBrowser({ ...EDIT, ...change });
    await pressInvite();
    expect(await question()).toBeVisible();
    expect(testRouter.push).not.toHaveBeenCalled();
  });
});

describe("Profile: Invite your members with a draft in the account", () => {
  it("does not ask when only the account has a draft", async () => {
    accountHas(OTHER);
    await pressInvite();
    await expectInvitesOpen();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expectAccountUntouched();
  });

  it("does not ask when the account has the same draft", async () => {
    putInBrowser(OTHER);
    accountHas({ ...OTHER, currentStep: "community-name" });
    await pressInvite();
    await expectInvitesOpen();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expectAccountUntouched();
  });

  it("does not ask for the sake of words kept on other Rules", async () => {
    putInBrowser(OTHER);
    accountHas(OTHER);
    keepWordsOf("r1", "r2");
    await pressInvite();
    await expectInvitesOpen();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(ownersOfKeptWords()).toEqual(["r1", "r2"]);
  });

  it.each([
    ["an answer", () => accountHas({ title: OTHER.title })],
    ["words kept on a card", () => keepCopy(undefined, CARD_WORDS)],
    [
      "a logo",
      () => readStagedLogo.mockResolvedValue(new File(["x"], "logo.png")),
    ],
    ["a logo nobody can read", () => readStagedLogo.mockRejectedValue(null)],
  ])("asks when the account lacks %s", async (_what, arrange) => {
    putInBrowser(OTHER);
    accountHas(OTHER);
    arrange();
    const user = await pressInvite();
    await user.click(
      within(await question()).getByRole("button", { name: invite.proceed }),
    );
    await expectInvitesOpen();
    expect(hasCardWordsOf(undefined)).toBe(false);
    expectAccountUntouched();
  });

  it("asks when the account cannot be read", async () => {
    putInBrowser(OTHER);
    accountReply = () => json({}, 500);
    await pressInvite();
    expect(await question()).toBeVisible();
    expect(browserDraft()).toEqual(OTHER);
    expect(testRouter.push).not.toHaveBeenCalled();
    expectAccountUntouched();
  });
});

describe("Profile: Invite your members while another tab writes", () => {
  const NEWER: CreateFlowState = { title: "River Repair Club" };
  const press = async (
    user: Awaited<ReturnType<typeof pressInvite>>,
    name: string,
  ) => user.click(within(await question()).getByRole("button", { name }));

  /** The next read of the logo stays open until the returned call. */
  function holdLogoRead() {
    let release = () => {};
    readStagedLogo.mockImplementationOnce(
      () => new Promise((resolve) => (release = () => resolve(null))),
    );
    return () => release();
  }

  it("asks once when nothing changed", async () => {
    putInBrowser(OTHER);
    const user = await pressInvite();
    await press(user, invite.proceed);
    await expectInvitesOpen();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it.each<[string, () => void]>([
    ["the draft", () => putInBrowser(NEWER)],
    [
      "the details of a value",
      () =>
        draftStorage.setItem(
          CORE_VALUE_DETAILS_STORAGE_KEY,
          JSON.stringify({ care: { meaning: "New words.", signals: "" } }),
        ),
    ],
    ["the words on a card", () => keepCopy(undefined, CARD_WORDS)],
    [
      "the logo",
      () => readStagedLogo.mockResolvedValue(new File(["x"], "logo.png")),
    ],
  ])("asks again when %s changed under the question", async (_what, write) => {
    putInBrowser(OTHER);
    const user = await pressInvite();
    await question();
    write();
    const newest = browserDraft();
    await press(user, invite.proceed);

    await waitFor(() => expect(readStagedLogo).toHaveBeenCalledTimes(2));
    await press(user, keep);
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(browserDraft()).toEqual(newest);
    expect(readLastPublishedRule()).toBeNull();
    expect(testRouter.push).not.toHaveBeenCalled();
    expectAccountUntouched();
  });

  it("asks about a draft written while the logo is read after a yes", async () => {
    putInBrowser(OTHER);
    const user = await pressInvite();
    await question();
    const release = holdLogoRead();
    await press(user, invite.proceed);
    await waitFor(() => expect(readStagedLogo).toHaveBeenCalledTimes(2));
    putInBrowser(NEWER);
    release();

    expect(await question()).toBeVisible();
    expect(browserDraft()).toEqual(NEWER);
    await press(user, invite.proceed);
    await expectInvitesOpen();
  });

  it("asks about a draft written on the way that needed no question", async () => {
    putInBrowser(EDIT);
    readStagedLogo.mockResolvedValueOnce(null);
    const release = holdLogoRead();
    await pressInvite();
    await waitFor(() => expect(readStagedLogo).toHaveBeenCalledTimes(2));
    putInBrowser(NEWER);
    release();

    expect(await question()).toBeVisible();
    expect(browserDraft()).toEqual(NEWER);
    expect(testRouter.push).not.toHaveBeenCalled();
  });
});
