import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import CreateFlowLayoutClient from "../../app/(app)/create/CreateFlowLayoutClient";
import { ConfirmStakeholdersScreen } from "../../app/(app)/create/screens/select/ConfirmStakeholdersScreen";
import {
  areInvitesPending,
  CREATE_FLOW_ANONYMOUS_KEY,
  CREATE_FLOW_ANONYMOUS_REV_KEY,
  setInvitesPending,
  setTransferPendingFlag,
} from "../../app/(app)/create/utils/anonymousDraftStorage";
import type { CreateFlowState } from "../../app/(app)/create/types";
import {
  addRuleStakeholder,
  deleteRuleStakeholder,
  fetchAuthSession,
  fetchRuleStakeholders,
  loadPublishedRuleDetail,
  loadServerDraft,
  publishRule,
  saveDraftToServer,
  updatePublishedRule,
  type RuleStakeholderListItem,
} from "../../lib/create/api";
import { requestMagicLink } from "../../lib/create/loginRequests";
import { MAX_STAKEHOLDER_EMAILS } from "../../lib/create/stakeholderLimits";
import { announce } from "../../lib/announce";
import { writeLastPublishedRule } from "../../lib/create/lastPublishedRule";
import { publishedRuleVersion } from "../../lib/create/publishedRuleVersion";
import {
  clearPendingCommunityAvatarFile,
  readPendingCommunityAvatarFile,
} from "../../lib/create/pendingCommunityAvatarUpload";
import { uploadCreateFlowFile } from "../../lib/create/uploadToServer";
import {
  act,
  cleanup,
  renderWithProviders as render,
  screen,
  waitFor,
} from "../utils/test-utils";
import { draftStorage } from "../../lib/create/draftAccount";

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

vi.mock("../../lib/announce", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  announce: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => nav.router,
  usePathname: () => nav.pathname,
  useSearchParams: () => new URLSearchParams(nav.query),
}));

vi.mock("../../lib/create/loginRequests", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  requestMagicLink: vi.fn(async () => ({ ok: true })),
}));

vi.mock("../../lib/create/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../lib/create/api")>();
  return {
    ...actual,
    fetchAuthSession: vi.fn(async () => ({
      user: { id: "u1", email: "maya@example.org" },
    })),
    fetchRuleStakeholders: vi.fn(async () => []),
    addRuleStakeholder: vi.fn(async () => ({ ok: true })),
    deleteRuleStakeholder: vi.fn(async () => ({ ok: true })),
    updatePublishedRule: vi.fn(async () => ({ ok: true })),
    publishRule: vi.fn(),
    loadPublishedRuleDetail: vi.fn(),
    loadServerDraft: vi.fn(async () => ({ ok: true, draft: null })),
    saveDraftToServer: vi.fn(async () => ({ ok: true })),
  };
});

vi.mock("../../lib/create/pendingCommunityAvatarUpload", () => ({
  readPendingCommunityAvatarFile: vi.fn(async () => null),
  clearPendingCommunityAvatarFile: vi.fn(async () => {}),
}));

vi.mock("../../lib/create/uploadToServer", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../lib/create/uploadToServer")>()),
  uploadCreateFlowFile: vi.fn(),
}));

// The minute before a second link is not what these tests are about.
vi.mock("../../app/hooks/useResendWait", () => ({
  useResendWait: () => ({ waiting: false, startWait: () => {} }),
}));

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
    draftStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY) ?? "{}",
  ) as CreateFlowState;

const agreeToSend = (answers: CreateFlowState) =>
  setInvitesPending(answers, answers);

function renderInvitePage(patch: CreateFlowState = {}) {
  window.localStorage.setItem(
    CREATE_FLOW_ANONYMOUS_KEY,
    JSON.stringify({ ...draft, ...patch }),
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

const messageBox = () => screen.getByRole("textbox", { name: /^Message/ });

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

  it("keeps the pressed button in focus as Sending and holds the rest", async () => {
    vi.mocked(publishRule).mockReturnValue(new Promise(() => {}));
    renderInvitePage();
    const send = await pressWhenReady("Send invitations");

    await waitFor(() => expect(send).toHaveAccessibleName("Sending"));
    expect(send).toHaveFocus();
    expect(send).toHaveAttribute("aria-busy", "true");
    // Held, but not turned off, which would make them too gray to read.
    for (const name of ["Finish without inviting", "Back"]) {
      const held = screen.getByRole("button", { name });
      expect(held).toBeEnabled();
      expect(held).toHaveAttribute("aria-disabled", "true");
      await userEvent.click(held);
    }
    expect(nav.router.push).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Add" })).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Remove rosa@example.org" }),
    ).toBeDisabled();
    expect(
      screen
        .getAllByRole("status")
        .some((node) => node.textContent === "Sending"),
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

  it("holds back a message that is too long, but not Finish without inviting", async () => {
    vi.mocked(publishRule).mockReturnValue(new Promise(() => {}));
    renderInvitePage({ inviteMessage: "a".repeat(501) });
    await pressWhenReady("Send invitations");
    expect(messageBox()).toHaveFocus();
    expect(messageBox()).toBeInvalid();
    expect(publishRule).not.toHaveBeenCalled();

    await pressWhenReady("Finish without inviting");
    await waitFor(() => expect(publishRule).toHaveBeenCalledTimes(1));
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
    await userEvent.type(messageBox(), "Email Maya");
    arrive({ ...draft, inviteMessage: "Come on Sunday" });
    expect(await screen.findByText("rosa@example.org")).toBeInTheDocument();
    expect(messageBox()).toHaveValue("Email Maya");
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
        "u1",
      ),
    );
    expect(screen.getByText("rosa@example.org")).toBeInTheDocument();
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Send invitations" }),
      ).toBeEnabled(),
    );
  });

  it("keeps another draft and its addresses when a finished Rule's invitations are opened by their address", async () => {
    nav.query = "manageStakeholders=1";
    writeLastPublishedRule(finished);
    renderInvitePage();

    await waitFor(() =>
      expect(nav.router.replace).toHaveBeenCalledWith("/create/completed"),
    );
    expect(storedDraft()).toMatchObject(draft);
    expect(addRuleStakeholder).not.toHaveBeenCalled();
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

  describe("an address still in the box", () => {
    const box = () => screen.getByRole("textbox", { name: /Add people/ });
    const sentTo = () =>
      vi
        .mocked(publishRule)
        .mock.calls.map(([payload]) => payload.stakeholderEmails);
    const type = async (words: string) => {
      await waitFor(() =>
        expect(
          screen.getByRole("button", { name: "Send invitations" }),
        ).toBeEnabled(),
      );
      await userEvent.type(box(), words);
    };
    beforeEach(() => {
      vi.mocked(publishRule).mockReturnValue(new Promise(() => {}));
    });
    afterEach(() => {
      vi.mocked(fetchAuthSession).mockReset();
    });

    it("is invited on its own", async () => {
      renderInvitePage({ stakeholderEmails: [] });
      await type("sam@example.org");
      await pressWhenReady("Send invitations");
      await waitFor(() => expect(sentTo()).toEqual([["sam@example.org"]]));
      expect(box()).toHaveValue("");
      expect(screen.getByText("sam@example.org")).toBeInTheDocument();
    });

    it("is invited with the people already added", async () => {
      renderInvitePage();
      await type("sam@example.org");
      await pressWhenReady("Send invitations");
      await waitFor(() =>
        expect(sentTo()).toEqual([["sam@example.org", "rosa@example.org"]]),
      );
    });

    it("is sent to once when it is on the list already", async () => {
      renderInvitePage();
      await type("Rosa@example.org");
      await pressWhenReady("Send invitations");
      await waitFor(() => expect(sentTo()).toEqual([["rosa@example.org"]]));
      expect(box()).toHaveValue("");
    });

    it.each([
      ["not an address", "sam at example", {}, "sam at example"],
      ["one good and one wrong", "sam@example.org, ana@", {}, "ana@"],
      [
        "one over the limit",
        "sam@example.org",
        {
          stakeholderEmails: Array.from(
            { length: MAX_STAKEHOLDER_EMAILS },
            (_, i) => `member${i}@example.org`,
          ),
        },
        "sam@example.org",
      ],
    ])("holds the send back for %s", async (_name, words, patch, left) => {
      renderInvitePage(patch);
      await type(words);
      await pressWhenReady("Send invitations");

      expect(box()).toHaveValue(left);
      expect(box()).toBeInvalid();
      expect(box()).toHaveFocus();
      expect(publishRule).not.toHaveBeenCalled();
    });

    it("stays out of Finish without inviting", async () => {
      renderInvitePage({ stakeholderEmails: [] });
      await type("sam@example.org");
      await pressWhenReady("Finish without inviting");
      await waitFor(() => expect(publishRule).toHaveBeenCalledTimes(1));
      expect(sentTo()).toEqual([undefined]);
      expect(box()).toHaveValue("sam@example.org");
    });

    it("is kept for a guest who has to log in first", async () => {
      vi.mocked(fetchAuthSession).mockResolvedValue({ user: null });
      renderInvitePage();
      await type("sam@example.org");
      await pressWhenReady("Send invitations");
      await userEvent.type(
        await screen.findByRole("textbox", { name: /email address/i }),
        "maya@example.org",
      );
      await userEvent.click(
        screen.getByRole("button", { name: "Send login link" }),
      );
      await waitFor(() => expect(requestMagicLink).toHaveBeenCalled());
      expect(storedDraft().stakeholderEmails).toEqual([
        "sam@example.org",
        "rosa@example.org",
      ]);
      expect(publishRule).not.toHaveBeenCalled();
    });

    describe("the press of a guest", () => {
      const pressAsGuest = async () => {
        vi.mocked(fetchAuthSession).mockResolvedValue({ user: null });
        renderInvitePage();
        await type("sam@example.org");
        await pressWhenReady("Send invitations");
        await userEvent.type(
          await screen.findByRole("textbox", { name: /email address/i }),
          "maya@example.org",
        );
      };
      const changeInAnotherTab = (change: CreateFlowState) =>
        act(() => {
          window.localStorage.setItem(
            CREATE_FLOW_ANONYMOUS_KEY,
            JSON.stringify({ ...storedDraft(), ...change }),
          );
          window.localStorage.setItem(
            CREATE_FLOW_ANONYMOUS_REV_KEY,
            String(Date.now() + 1000),
          );
          window.dispatchEvent(
            new StorageEvent("storage", { key: CREATE_FLOW_ANONYMOUS_KEY }),
          );
        });
      const askForLink = async (button: string, times = 1) => {
        await userEvent.click(screen.getByRole("button", { name: button }));
        await screen.findByRole("button", { name: "Send a new link" });
        await waitFor(() =>
          expect(requestMagicLink).toHaveBeenCalledTimes(times),
        );
        const [, path, sent] = vi.mocked(requestMagicLink).mock.lastCall ?? [];
        const saveId = new URLSearchParams(path?.split("?")[1]).get(
          "draftSave",
        );
        expect(saveId).toBeTruthy();
        return { saveId, sent: sent as CreateFlowState };
      };
      const everyone = [
        "sam@example.org",
        "rosa@example.org",
        "ana@example.org",
      ];

      it("counts for the list and the address in the box, also with a second link", async () => {
        await pressAsGuest();
        const first = await askForLink("Send login link");
        expect(first.sent.stakeholderEmails).toEqual(everyone.slice(0, 2));
        expect(areInvitesPending(first.saveId, storedDraft())).toBe(true);
        const second = await askForLink("Send a new link", 2);
        expect(areInvitesPending(first.saveId, storedDraft())).toBe(false);
        expect(areInvitesPending(second.saveId, storedDraft())).toBe(true);
      });

      it.each([
        ["person", { stakeholderEmails: everyone }],
        ["agreement", { selectedMembershipMethodIds: ["membership-by-token"] }],
      ])(
        "does not count for one more %s from another tab before the link",
        async (_name, change) => {
          await pressAsGuest();
          changeInAnotherTab(change);
          const { saveId, sent } = await askForLink("Send login link");
          expect(sent).toMatchObject(change);
          expect(storedDraft()).toMatchObject(change);
          expect(areInvitesPending(saveId, storedDraft())).toBe(false);
        },
      );

      it("does not count for a person added before the second link", async () => {
        await pressAsGuest();
        const first = await askForLink("Send login link");
        changeInAnotherTab({ stakeholderEmails: everyone });
        const second = await askForLink("Send a new link", 2);
        expect(second.sent.stakeholderEmails).toEqual(everyone);
        for (const { saveId } of [first, second]) {
          expect(areInvitesPending(saveId, storedDraft())).toBe(false);
        }
      });
    });

    it("asks a guest for no login while it is wrong", async () => {
      vi.mocked(fetchAuthSession).mockResolvedValue({ user: null });
      renderInvitePage();
      await type("sam at example");
      await pressWhenReady("Send invitations");
      expect(box()).toBeInvalid();
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

      await userEvent.clear(box());
      await pressWhenReady("Send invitations");
      expect(await screen.findByRole("dialog")).toBeInTheDocument();
    });
  });

  describe("after the login Send invitations asked for", () => {
    beforeEach(() => {
      vi.stubEnv("NEXT_PUBLIC_ENABLE_BACKEND_SYNC", "true");
      vi.mocked(publishRule).mockReturnValue(new Promise(() => {}));
      nav.query = "syncDraft=1&draftSave=save-1";
      setTransferPendingFlag("save-1");
    });

    const list = {
      stakeholderEmails: ["rosa@example.org", "sam@example.org"],
    };
    const isReadyToPress = async () => {
      await waitFor(() =>
        expect(nav.router.replace).toHaveBeenCalledWith(
          "/create/confirm-stakeholders",
        ),
      );
      const send = await screen.findByRole("button", {
        name: "Send invitations",
      });
      await waitFor(() => expect(send).toBeEnabled());
      expect(publishRule).not.toHaveBeenCalled();
    };

    it("sends the invitations once, without a second press and not again on a reload", async () => {
      agreeToSend({ ...draft, ...list });
      renderInvitePage(list);
      await waitFor(() => expect(publishRule).toHaveBeenCalledTimes(1));
      expect(vi.mocked(publishRule).mock.calls[0]?.[0]).toMatchObject(list);
      expect(saveDraftToServer).toHaveBeenCalledTimes(1);

      cleanup();
      vi.mocked(loadServerDraft).mockResolvedValue({
        ok: true,
        draft: { ...draft, ...list },
      });
      render(
        <CreateFlowLayoutClient>
          <ConfirmStakeholdersScreen />
        </CreateFlowLayoutClient>,
      );
      expect(await screen.findByText("sam@example.org")).toBeInTheDocument();
      await waitFor(() =>
        expect(
          screen.getByRole("button", { name: "Send invitations" }),
        ).toBeEnabled(),
      );
      expect(publishRule).toHaveBeenCalledTimes(1);
    });

    it.each([
      ["the list", list],
      ["the message", { inviteMessage: "We meet on Sunday." }],
      [
        "an agreement",
        { selectedMembershipMethodIds: ["membership-by-token"] },
      ],
    ])(
      "waits for a press when %s changed after the link was asked for",
      async (_name, change) => {
        agreeToSend(draft);
        renderInvitePage(change);
        await isReadyToPress();
        expect(saveDraftToServer).toHaveBeenCalledWith(
          expect.objectContaining(change),
          "u1",
        );
        expect(screen.getByText("rosa@example.org")).toBeInTheDocument();
      },
    );

    it("sends them with a logo that only gets its address after the login", async () => {
      const url = "/api/uploads/11111111-1111-4111-8111-111111111111";
      let waiting: File | null = new File(["logo"], "mill.png");
      vi.mocked(readPendingCommunityAvatarFile).mockImplementation(
        async () => waiting,
      );
      vi.mocked(clearPendingCommunityAvatarFile).mockImplementation(
        async () => {
          waiting = null;
        },
      );
      vi.mocked(uploadCreateFlowFile).mockResolvedValue({
        url,
        id: "11111111-1111-4111-8111-111111111111",
        mimeType: "image/png",
        byteLength: 4,
      });
      // Long enough for the page to write the address into the browser's draft.
      vi.mocked(saveDraftToServer).mockImplementationOnce(async () => {
        await waitFor(() => expect(storedDraft().communityAvatarUrl).toBe(url));
        return { ok: true };
      });
      const named = { communityAvatarFileName: "mill.png" };
      agreeToSend({ ...draft, ...named });
      renderInvitePage(named);
      await waitFor(() => expect(publishRule).toHaveBeenCalledTimes(1));
      expect(vi.mocked(publishRule).mock.calls[0]?.[0]).toMatchObject({
        stakeholderEmails: draft.stakeholderEmails,
        document: { communityAvatarUrl: url },
      });
    });

    it("waits for a press when something was typed during the save", async () => {
      let finish = () => {};
      vi.mocked(saveDraftToServer).mockReturnValueOnce(
        new Promise((resolve) => {
          finish = () => resolve({ ok: true });
        }),
      );
      agreeToSend(draft);
      renderInvitePage();
      await waitFor(() => expect(saveDraftToServer).toHaveBeenCalled());
      await userEvent.type(messageBox(), "Ask at the meeting");
      finish();
      await isReadyToPress();
      expect(messageBox()).toHaveValue("Ask at the meeting");
    });

    it("waits for a press when another tab changed the draft during the save", async () => {
      vi.mocked(saveDraftToServer).mockImplementationOnce(async () => {
        draftStorage.setItem(
          CREATE_FLOW_ANONYMOUS_KEY,
          JSON.stringify({ ...draft, stakeholderEmails: [] }),
        );
        return { ok: true };
      });
      agreeToSend(draft);
      renderInvitePage();
      await isReadyToPress();
    });

    it("waits for a press when the login was for something else", async () => {
      renderInvitePage();
      await waitFor(() => expect(saveDraftToServer).toHaveBeenCalled());
      await waitFor(() =>
        expect(nav.router.replace).toHaveBeenCalledWith(
          "/create/confirm-stakeholders",
        ),
      );
      expect(publishRule).not.toHaveBeenCalled();
    });
  });

  describe("inviting to a finished Rule", () => {
    const box = () => screen.getByRole("textbox", { name: /Add people/ });
    const row = (
      email: string,
      status: RuleStakeholderListItem["status"] = "pending",
    ): RuleStakeholderListItem => ({
      id: `row-${email}`,
      email,
      invitedAt: "2026-12-20T10:00:00.000Z",
      acceptedAt: null,
      status,
    });
    const isOnRule = (...rows: RuleStakeholderListItem[]) =>
      vi.mocked(fetchRuleStakeholders).mockResolvedValue(rows);
    const line = (email: string) =>
      screen.getByText(email).parentElement as HTMLElement;
    const openFromProfile = async () => {
      nav.query = "manageStakeholders=1";
      writeLastPublishedRule(finished);
      render(
        <CreateFlowLayoutClient>
          <ConfirmStakeholdersScreen />
        </CreateFlowLayoutClient>,
      );
      // The page is drawn again when the copy of the Rule has been read.
      await waitFor(() => expect(box()).toBeEnabled());
      await waitFor(() =>
        expect(screen.getByRole("button", { name: "Back" })).toBeEnabled(),
      );
    };
    const mailedTo = () =>
      vi
        .mocked(addRuleStakeholder)
        .mock.calls.map(([, email, message]) => [email, message]);

    /** The save on the way out asks for the Rule the send has just made. */
    const serveFinishedRule = () =>
      vi.mocked(loadPublishedRuleDetail).mockImplementation(async (id) => {
        const [{ title, summary, document }] =
          vi.mocked(publishRule).mock.lastCall!;
        return {
          ok: true,
          detail: {
            viewerIsOwner: true,
            rule: { id, title, summary, document },
          },
        } as unknown as Awaited<ReturnType<typeof loadPublishedRuleDetail>>;
      });

    beforeEach(() => {
      vi.mocked(fetchAuthSession).mockResolvedValue({
        user: { id: "u1", email: "maya@example.org" },
      });
      vi.mocked(publishRule).mockResolvedValue({
        ok: true,
        id: "rule-9",
        title: "Oak Park Commons",
      });
      isOnRule();
    });
    afterEach(() => {
      window.history.replaceState(null, "", "/");
    });

    it("stays on the page after the send and says so once", async () => {
      renderInvitePage({ inviteMessage: "We meet on Sunday." });
      isOnRule(row("rosa@example.org"));
      const send = await pressWhenReady("Send invitations");

      await waitFor(() => expect(send).toHaveAccessibleName("Done"));
      expect(send).toHaveFocus();
      expect(nav.router.push).not.toHaveBeenCalled();
      expect(
        screen.getByText("Your invitations are on their way."),
      ).toBeInTheDocument();
      expect(line("rosa@example.org")).toHaveTextContent(/Can read$/);
      expect(messageBox()).toHaveValue("");
      expect(
        screen.queryByRole("button", { name: "Finish without inviting" }),
      ).not.toBeInTheDocument();
      expect(vi.mocked(announce).mock.calls).toEqual([
        ["One invitation was sent."],
      ]);
      expect(storedDraft().stakeholderEmails ?? []).toEqual([]);
      expect(storedDraft().inviteMessage).toBeUndefined();

      await userEvent.click(send);
      expect(nav.router.push).toHaveBeenCalledTimes(1);
      const [path] = vi.mocked(nav.router.push).mock.calls[0]!;
      expect(path).toMatch(/^\/create\/completed/);
      expect(path).not.toContain("celebrate");
      expect(publishRule).toHaveBeenCalledTimes(1);
      expect(addRuleStakeholder).not.toHaveBeenCalled();
      expect(updatePublishedRule).not.toHaveBeenCalled();
    });

    it("sends a later invitation without the message of the one before", async () => {
      renderInvitePage({ inviteMessage: "We meet on Sunday." });
      isOnRule(row("rosa@example.org"));
      await pressWhenReady("Send invitations");
      await screen.findByRole("button", { name: "Done" });

      await userEvent.type(box(), "sam@example.org{Enter}");
      expect(
        screen.getByText(
          "One new person will get an email with a private link to read the Rule.",
        ),
      ).toBeInTheDocument();
      await pressWhenReady("Send invitations");

      await waitFor(() =>
        expect(mailedTo()).toEqual([["sam@example.org", ""]]),
      );
      expect(vi.mocked(addRuleStakeholder).mock.calls[0]![0]).toBe("rule-9");
      expect(await screen.findByRole("button", { name: "Done" })).toBeEnabled();
      expect(publishRule).toHaveBeenCalledTimes(1);
    });

    it("goes on without a logo the first save left out, as no change of the person's", async () => {
      const url = "/api/uploads/11111111-1111-4111-8111-111111111111";
      vi.mocked(publishRule).mockResolvedValue({
        ok: true,
        id: "rule-9",
        title: "Oak Park Commons",
        logoRemoved: true,
      });
      renderInvitePage({
        communityAvatarUrl: url,
        communityAvatarFileName: "mill.png",
      });
      isOnRule(row("rosa@example.org"));
      await pressWhenReady("Send invitations");
      await screen.findByRole("button", { name: "Done" });

      const { title, summary, document } =
        vi.mocked(publishRule).mock.lastCall![0];
      const { communityAvatarUrl, ...savedDocument } = document;
      expect(communityAvatarUrl).toBe(url);
      await waitFor(() =>
        expect(storedDraft()).toMatchObject({
          editingPublishedRuleId: "rule-9",
          editingRuleVersion: publishedRuleVersion({
            title,
            summary,
            document: savedDocument,
          }),
        }),
      );
      expect(storedDraft().communityAvatarUrl).toBeUndefined();
      expect(storedDraft().communityAvatarFileName).toBeUndefined();

      await userEvent.type(box(), "sam@example.org{Enter}");
      await pressWhenReady("Send invitations");
      await waitFor(() =>
        expect(mailedTo()).toEqual([["sam@example.org", ""]]),
      );
      await pressWhenReady("Done");
      expect(nav.router.push).toHaveBeenCalledExactlyOnceWith(
        expect.stringMatching(/^\/create\/completed/),
      );
      expect(updatePublishedRule).not.toHaveBeenCalled();
      expect(publishRule).toHaveBeenCalledTimes(1);
    });

    it("sends the message to new people only when opened from Profile", async () => {
      isOnRule(row("rosa@example.org"), row("ana@example.org", "accepted"));
      await openFromProfile();
      expect(await screen.findByText("rosa@example.org")).toBeInTheDocument();
      expect(line("rosa@example.org")).toHaveTextContent(/Can read$/);
      expect(line("ana@example.org")).toHaveTextContent(/Can read$/);
      expect(screen.getByRole("button", { name: "Done" })).toBeEnabled();

      await userEvent.type(messageBox(), "Welcome!");
      await userEvent.type(box(), "sam@example.org{Enter}");
      await pressWhenReady("Send invitations");
      await waitFor(() =>
        expect(mailedTo()).toEqual([["sam@example.org", "Welcome!"]]),
      );
      expect(updatePublishedRule).not.toHaveBeenCalled();
      expect(publishRule).not.toHaveBeenCalled();
      expect(deleteRuleStakeholder).not.toHaveBeenCalled();
    });

    it("counts a person who is on the Rule already as a repeat", async () => {
      isOnRule(row("rosa@example.org"));
      await openFromProfile();
      await screen.findByText("rosa@example.org");
      await userEvent.type(box(), "rosa@example.org");
      await pressWhenReady("Send invitations");
      expect(box()).toHaveValue("");
      expect(await screen.findByRole("button", { name: "Done" })).toBeEnabled();
      expect(addRuleStakeholder).not.toHaveBeenCalled();
      expect(nav.router.push).not.toHaveBeenCalled();
    });

    it("names people whose mail never went, and sends to them alone", async () => {
      isOnRule(row("rosa@example.org"), row("sam@example.org", "unsent"));
      await openFromProfile();
      expect(await screen.findByText("Not sent")).toBeInTheDocument();
      expect(line("sam@example.org")).toHaveTextContent(/Not sent$/);
      expect(
        screen.getByText(
          "One person did not get their link. The other one has it.",
        ),
      ).toBeInTheDocument();
      await userEvent.click(screen.getByRole("button", { name: /^Send again/ }));
      await waitFor(() => expect(mailedTo()).toEqual([["sam@example.org", ""]]));
    });

    it("takes a reader off the Rule at once", async () => {
      isOnRule(row("rosa@example.org"), row("sam@example.org"));
      await openFromProfile();
      await userEvent.click(
        await screen.findByRole("button", { name: "Remove rosa@example.org" }),
      );
      await waitFor(() =>
        expect(screen.queryByText("rosa@example.org")).not.toBeInTheDocument(),
      );
      expect(deleteRuleStakeholder).toHaveBeenCalledWith(
        "rule-1",
        "row-rosa@example.org",
      );
      expect(
        screen.getByRole("button", { name: "Remove sam@example.org" }),
      ).toHaveFocus();
    });

    it("keeps a reader the server did not take off, and says why", async () => {
      isOnRule(row("rosa@example.org"));
      vi.mocked(deleteRuleStakeholder).mockResolvedValueOnce({
        ok: false,
        error: "Database unavailable",
        status: 500,
      });
      await openFromProfile();
      const remove = await screen.findByRole("button", {
        name: "Remove rosa@example.org",
      });
      await userEvent.click(remove);
      expect(
        await screen.findByText("Could not remove rosa@example.org"),
      ).toBeInTheDocument();
      expect(
        screen.getByText("Something went wrong. Try again."),
      ).toBeInTheDocument();
      expect(screen.queryByText(/Database/)).not.toBeInTheDocument();
      expect(remove).toHaveFocus();
    });

    it("says when the list could not be read, and not that nobody is on it", async () => {
      vi.mocked(fetchRuleStakeholders).mockResolvedValue(null);
      await openFromProfile();
      expect(
        await screen.findByText(
          "Could not load the list. Refresh and try again.",
        ),
      ).toBeInTheDocument();
      expect(screen.queryByText("Only you so far.")).not.toBeInTheDocument();
    });

    it.each(["Back", "Done"])(
      "leaves by %s without a question, a save of the Rule or a used-up copy",
      async (name) => {
        isOnRule(row("rosa@example.org"));
        await openFromProfile();
        await screen.findByText("rosa@example.org");
        await userEvent.click(screen.getByRole("button", { name }));
        expect(nav.router.push).toHaveBeenCalledExactlyOnceWith(
          "/create/completed",
        );
        expect(updatePublishedRule).not.toHaveBeenCalled();
        expect(storedDraft()).toEqual({});
      },
    );

    it("shows Done beside Send invitations only while somebody can be sent to", async () => {
      await openFromProfile();
      expect(screen.getAllByRole("button", { name: "Done" })).toHaveLength(1);
      await userEvent.type(box(), "sam@example.org{Enter}");
      expect(
        screen.getByRole("button", { name: "Send invitations" }),
      ).toBeEnabled();
      expect(screen.getAllByRole("button", { name: "Done" })).toHaveLength(1);
      await userEvent.click(
        screen.getByRole("button", { name: "Remove sam@example.org" }),
      );
      expect(
        screen.queryByRole("button", { name: "Send invitations" }),
      ).toBeNull();
      expect(screen.getAllByRole("button", { name: "Done" })).toHaveLength(1);
    });

    it("says that readers get no second email only when there are some", async () => {
      const first = /^Everyone you add gets a private link by email\./;
      const again =
        "People you already invited can still read the Rule. Only new people get an email.";
      isOnRule(row("rosa@example.org"));
      await openFromProfile();
      await waitFor(() =>
        expect(screen.getByText(again)).not.toHaveClass("invisible"),
      );
      expect(screen.getByText(first)).toHaveClass("invisible");

      await pressWhenReady("Remove rosa@example.org");
      await waitFor(() =>
        expect(screen.getByText(first)).not.toHaveClass("invisible"),
      );
      expect(screen.getByText(again)).toHaveClass("invisible");
    });

    it.each([
      ["Exit", "a name", () => userEvent.type(box(), "sam@example.org{Enter}")],
      ["Exit", "a typed address", () => userEvent.type(box(), "sam@")],
      ["Exit", "a message", () => userEvent.type(messageBox(), "Welcome!")],
      ["Back", "a name", () => userEvent.type(box(), "sam@example.org{Enter}")],
      ["Back", "a typed address", () => userEvent.type(box(), "sam@")],
      ["Done", "a name", () => userEvent.type(box(), "sam@example.org{Enter}")],
      ["Done", "a typed address", () => userEvent.type(box(), "sam@")],
      ["Done", "a message", () => userEvent.type(messageBox(), "Welcome!")],
    ])("asks before %s deletes %s", async (name, _what, add) => {
      await openFromProfile();
      await add();
      const path = name === "Exit" ? "/" : "/create/completed";
      await pressWhenReady(name);
      await pressWhenReady("Stay here");
      expect(nav.router.push).not.toHaveBeenCalled();
      expect(storedDraft().editingPublishedRuleId).toBe("rule-1");

      await pressWhenReady(name);
      await pressWhenReady("Leave without sending");
      await waitFor(() =>
        expect(nav.router.push).toHaveBeenCalledExactlyOnceWith(path),
      );
      expect(storedDraft()).toEqual({});
      expect(addRuleStakeholder).not.toHaveBeenCalled();
    });

    it("asks nothing about people whose mail failed, who are on the Rule", async () => {
      isOnRule(row("sam@example.org", "unsent"));
      await openFromProfile();
      await screen.findByText("Not sent");
      await pressWhenReady("Exit");
      expect(nav.router.push).toHaveBeenCalledExactlyOnceWith("/");
    });

    describe("Exit while a send runs", () => {
      const startSend = async () => {
        let answer = (
          _result: Awaited<ReturnType<typeof addRuleStakeholder>>,
        ) => {};
        vi.mocked(addRuleStakeholder).mockReturnValueOnce(
          new Promise((resolve) => {
            answer = resolve;
          }),
        );
        await openFromProfile();
        await userEvent.type(box(), "sam@example.org{Enter}");
        await userEvent.type(box(), "ana@example.org{Enter}");
        await pressWhenReady("Send invitations");
        await waitFor(() => expect(addRuleStakeholder).toHaveBeenCalled());
        return answer;
      };

      it("waits, then leaves once everyone was reached", async () => {
        const answer = await startSend();
        await pressWhenReady("Back");
        await pressWhenReady("Done");
        await pressWhenReady("Exit");
        expect(nav.router.push).not.toHaveBeenCalled();
        expect(storedDraft().stakeholderEmails).toHaveLength(2);

        answer({ ok: true });
        await waitFor(() =>
          expect(nav.router.push).toHaveBeenCalledExactlyOnceWith("/"),
        );
        expect(mailedTo().map(([email]) => email)).toEqual([
          "ana@example.org",
          "sam@example.org",
        ]);
        expect(screen.queryByText("Leave without sending?")).toBeNull();
      });

      it.each([
        [
          "a mail that failed",
          { ok: false, error: "x", status: 502, mailFailed: true },
        ],
        ["a limit", { ok: false, error: "Limit reached.", status: 429 }],
        ["a lost connection", { ok: false, error: "x", status: 0 }],
      ] as const)(
        "stays and shows who was not reached after %s",
        async (_what, result) => {
          const answer = await startSend();
          await pressWhenReady("Exit");
          answer(result);

          expect(
            await screen.findByRole(
              "button",
              { name: /^Send again/ },
              { timeout: 6000 },
            ),
          ).toBeEnabled();
          expect(line("ana@example.org")).toHaveTextContent(/Not sent$/);
          expect(nav.router.push).not.toHaveBeenCalled();

          await pressWhenReady("Exit");
          await pressWhenReady("Stay here");
          expect(nav.router.push).not.toHaveBeenCalled();
          expect(storedDraft().stakeholderEmails).toContain("ana@example.org");
        },
        15_000,
      );

      it("stays when the login ended", async () => {
        const answer = await startSend();
        await pressWhenReady("Exit");
        answer({ ok: false, error: "x", status: 401 });
        await waitFor(() =>
          expect(
            screen.getByRole("button", { name: /^Send invitations/ }),
          ).not.toHaveAttribute("aria-busy"),
        );
        expect(nav.router.push).not.toHaveBeenCalled();
        expect(storedDraft().stakeholderEmails).toHaveLength(2);
      });
    });

    it("asks before Save and exit deletes people a first send did not reach", async () => {
      vi.mocked(publishRule).mockResolvedValue({
        ok: true,
        id: "rule-9",
        title: "Oak Park Commons",
        failedEmails: ["rosa@example.org"],
      });
      serveFinishedRule();
      renderInvitePage();
      await pressWhenReady("Send invitations");
      await screen.findByRole("button", { name: /^Send again/ });
      await pressWhenReady("Save and exit");
      await pressWhenReady("Stay here");
      expect(updatePublishedRule).not.toHaveBeenCalled();
      expect(nav.router.push).not.toHaveBeenCalled();
      expect(storedDraft().failedInviteEmails).toEqual(["rosa@example.org"]);

      await pressWhenReady("Save and exit");
      await pressWhenReady("Leave without sending");
      await waitFor(() =>
        expect(nav.router.push).toHaveBeenCalledExactlyOnceWith("/"),
      );
      expect(updatePublishedRule).toHaveBeenCalledOnce();
    });

    describe("a person taken off after a send that reached only some", () => {
      const sendAndRemoveRosa = async () => {
        vi.mocked(publishRule).mockResolvedValue({
          ok: true,
          id: "rule-9",
          title: "Oak Park Commons",
          failedEmails: ["ana@example.org"],
        });
        serveFinishedRule();
        isOnRule(row("rosa@example.org"), row("sam@example.org"));
        renderInvitePage({
          stakeholderEmails: [
            "rosa@example.org",
            "sam@example.org",
            "ana@example.org",
          ],
        });
        await pressWhenReady("Send invitations");
        await screen.findByRole("button", { name: /^Send again/ });
        await pressWhenReady("Remove rosa@example.org");
        expect(deleteRuleStakeholder).not.toHaveBeenCalled();
      };

      it("loses their access with Save and exit, not by asking to stay", async () => {
        await sendAndRemoveRosa();
        await pressWhenReady("Save and exit");
        await pressWhenReady("Stay here");
        expect(deleteRuleStakeholder).not.toHaveBeenCalled();

        await pressWhenReady("Save and exit");
        await pressWhenReady("Leave without sending");
        await waitFor(() =>
          expect(nav.router.push).toHaveBeenCalledExactlyOnceWith("/"),
        );
        expect(deleteRuleStakeholder).toHaveBeenCalledExactlyOnceWith(
          "rule-9",
          "row-rosa@example.org",
        );
        expect(addRuleStakeholder).not.toHaveBeenCalled();
      });

      it("keeps the page, the list and the note about them when that fails", async () => {
        await sendAndRemoveRosa();
        vi.mocked(deleteRuleStakeholder).mockResolvedValueOnce({
          ok: false,
          error: "x",
          status: 0,
        });
        await pressWhenReady("Save and exit");
        await pressWhenReady("Leave without sending");
        expect(
          await screen.findByText("Your changes did not save"),
        ).toBeInTheDocument();
        expect(nav.router.push).not.toHaveBeenCalled();
        expect(storedDraft().stakeholderEmails).toEqual([
          "sam@example.org",
          "ana@example.org",
        ]);
        expect(storedDraft().inviteAttempt?.emails).toContain(
          "rosa@example.org",
        );

        await pressWhenReady("Save and exit");
        await pressWhenReady("Leave without sending");
        await waitFor(() =>
          expect(nav.router.push).toHaveBeenCalledExactlyOnceWith("/"),
        );
        expect(deleteRuleStakeholder).toHaveBeenCalledTimes(2);
      });

      it("is looked up on the server first when a finished Rule's list was not read", async () => {
        isOnRule();
        await openFromProfile();
        await userEvent.type(box(), "sam@example.org{Enter}");
        await userEvent.type(box(), "ana@example.org{Enter}");
        vi.mocked(addRuleStakeholder).mockResolvedValueOnce({
          ok: false,
          error: "x",
          status: 502,
          mailFailed: true,
        });
        vi.mocked(fetchRuleStakeholders)
          .mockResolvedValueOnce([])
          .mockResolvedValue(null);
        await pressWhenReady("Send invitations");
        await screen.findByRole("button", { name: /^Send again/ });

        await pressWhenReady("Remove sam@example.org");
        expect(
          await screen.findByText("Could not remove sam@example.org"),
        ).toBeInTheDocument();
        expect(storedDraft().stakeholderEmails).toContain("sam@example.org");

        isOnRule(row("sam@example.org"));
        await pressWhenReady("Remove sam@example.org");
        await waitFor(() =>
          expect(deleteRuleStakeholder).toHaveBeenCalledExactlyOnceWith(
            "rule-1",
            "row-sam@example.org",
          ),
        );
        await waitFor(() =>
          expect(screen.queryByText("sam@example.org")).toBeNull(),
        );
      });
    });

    it("lets a first send finish before Save and exit leaves", async () => {
      let answer = (_result: Awaited<ReturnType<typeof publishRule>>) => {};
      vi.mocked(publishRule).mockReturnValueOnce(
        new Promise((resolve) => {
          answer = resolve;
        }),
      );
      renderInvitePage();
      await pressWhenReady("Send invitations");
      await waitFor(() => expect(publishRule).toHaveBeenCalled());
      await pressWhenReady("Save and exit");
      expect(saveDraftToServer).not.toHaveBeenCalled();
      expect(nav.router.push).not.toHaveBeenCalled();
      answer({ ok: true, id: "rule-9", title: "Oak Park Commons" });
      await waitFor(() =>
        expect(nav.router.push).toHaveBeenCalledExactlyOnceWith("/"),
      );
    });

    it("keeps the page and the message when some mails fail", async () => {
      vi.mocked(publishRule).mockResolvedValue({
        ok: true,
        id: "rule-9",
        title: "Oak Park Commons",
        failedEmails: ["ana@example.org"],
      });
      renderInvitePage({
        stakeholderEmails: ["rosa@example.org", "sam@example.org", "ana@example.org"],
        inviteMessage: "We meet on Sunday.",
      });
      await pressWhenReady("Send invitations");
      expect(
        await screen.findByText(
          "One person did not get their link. The other two have it.",
        ),
      ).toBeInTheDocument();
      expect(line("ana@example.org")).toHaveTextContent(/Not sent$/);
      expect(line("sam@example.org")).toHaveTextContent(/Can read$/);
      expect(messageBox()).toHaveValue("We meet on Sunday.");
      expect(
        screen.getByRole("button", { name: /^Send again/ }),
      ).toBeEnabled();
    });
  });
});
