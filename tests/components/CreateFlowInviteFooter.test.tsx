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
  fetchAuthSession,
  fetchRuleStakeholders,
  loadServerDraft,
  publishRule,
  requestMagicLink,
  saveDraftToServer,
} from "../../lib/create/api";
import { MAX_STAKEHOLDER_EMAILS } from "../../lib/create/stakeholderLimits";
import { writeLastPublishedRule } from "../../lib/create/lastPublishedRule";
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
    requestMagicLink: vi.fn(async () => ({ ok: true })),
  };
});

vi.mock("../../lib/create/pendingCommunityAvatarUpload", () => ({
  readPendingCommunityAvatarFile: vi.fn(async () => null),
  clearPendingCommunityAvatarFile: vi.fn(async () => {}),
}));

vi.mock("../../lib/create/uploadToServer", () => ({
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
    window.localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY) ?? "{}",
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

  it("puts how people can suggest changes into the Rule", async () => {
    vi.mocked(publishRule).mockReturnValue(new Promise(() => {}));
    renderInvitePage();
    await userEvent.type(suggestBox(), "Email Maya ");
    await pressWhenReady("Send invitations");
    await waitFor(() =>
      expect(vi.mocked(publishRule).mock.calls[0]?.[0].document).toMatchObject({
        howToSuggestChanges: "Email Maya",
      }),
    );
    expect(suggestBox()).toBeDisabled();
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
        expect(sentTo()).toEqual([["rosa@example.org", "sam@example.org"]]),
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
        "rosa@example.org",
        "sam@example.org",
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
        "rosa@example.org",
        "sam@example.org",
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
      await userEvent.type(suggestBox(), "Ask at the meeting");
      finish();
      await isReadyToPress();
      expect(suggestBox()).toHaveValue("Ask at the meeting");
    });

    it("waits for a press when another tab changed the draft during the save", async () => {
      vi.mocked(saveDraftToServer).mockImplementationOnce(async () => {
        window.localStorage.setItem(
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
});
