import { useSearchParams } from "next/navigation";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useCreateFlow } from "../../app/(app)/create/context/CreateFlowContext";
import { PostLoginDraftTransfer } from "../../app/(app)/create/PostLoginDraftTransfer";
import {
  CREATE_FLOW_ANONYMOUS_KEY,
  CREATE_FLOW_TRANSFER_PENDING_KEY,
  clearAnonymousCreateFlowStorage,
} from "../../app/(app)/create/utils/anonymousDraftStorage";
import {
  keepCopy,
  readKeptCopies,
} from "../../app/(app)/create/utils/openCardStorage";
import { markAccountDraftUnread } from "../../app/(app)/create/utils/unreadAccountDraft";
import {
  fetchAuthSession,
  loadServerDraft,
  saveDraftToServer,
} from "../../lib/create/api";
import type { MethodCardWorkingCopy } from "../../lib/create/methodCardWorkingCopy";
import messages from "../../messages/en/index";
import { flushPendingCommunityAvatar } from "../../lib/create/flushPendingCommunityAvatar";
import { startNextLogoDraft } from "../../lib/create/logoDraft";
import { clearPendingCommunityAvatarFile } from "../../lib/create/pendingCommunityAvatarUpload";
import type { CreateFlowState } from "../../app/(app)/create/types";
import {
  keepWordsOf,
  keepWordsSavedFor,
  ownersOfKeptWords,
} from "../utils/keptWords";
import {
  fireEvent,
  renderWithProviders as render,
  screen,
  waitFor,
} from "../utils/test-utils";
import { testPathname, testRouter } from "../mocks/navigation";
import "@testing-library/jest-dom/vitest";

vi.mock("../../lib/create/api", () => ({
  fetchAuthSession: vi.fn(),
  loadServerDraft: vi.fn(),
  saveDraftToServer: vi.fn().mockResolvedValue({ ok: true }),
}));

vi.mock("../../lib/create/flushPendingCommunityAvatar", async (original) => ({
  ...(await original<
    typeof import("../../lib/create/flushPendingCommunityAvatar")
  >()),
  flushPendingCommunityAvatar: vi.fn(),
}));

vi.mock("../../lib/create/pendingCommunityAvatarUpload", () => ({
  clearPendingCommunityAvatarFile: vi.fn().mockResolvedValue(undefined),
  readPendingCommunityAvatarFile: vi.fn().mockResolvedValue(null),
  storePendingCommunityAvatarFile: vi.fn(),
}));

function mockSearchParams(value: string) {
  vi.mocked(useSearchParams).mockReturnValue(
    new URLSearchParams(value) as NonNullable<
      ReturnType<typeof useSearchParams>
    >,
  );
}

const replace = testRouter.replace;
const sessionUser = { id: "user-1", email: "maya@example.com" };

function StateProbe() {
  const { state, updateState, clearState, markCreateFlowInteraction } =
    useCreateFlow();
  return (
    <div>
      <button
        type="button"
        onClick={() => {
          markCreateFlowInteraction();
          updateState({ summary: "Typed meanwhile" });
        }}
      >
        type
      </button>
      <button
        type="button"
        onClick={() => {
          clearState();
          clearAnonymousCreateFlowStorage();
        }}
      >
        start over
      </button>
      <span data-testid="summary">{state.summary ?? ""}</span>
      <span data-testid="title">{state.title ?? ""}</span>
      <span data-testid="revision">{state.serverDraftRevision ?? ""}</span>
      <span data-testid="avatar">{state.communityAvatarUrl ?? ""}</span>
    </div>
  );
}

describe("PostLoginDraftTransfer", () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem(
      CREATE_FLOW_ANONYMOUS_KEY,
      JSON.stringify({ title: "Garden Club" }),
    );
    localStorage.setItem(CREATE_FLOW_TRANSFER_PENDING_KEY, "save-1");
    mockSearchParams("syncDraft=1&draftSave=save-1");
    vi.mocked(flushPendingCommunityAvatar).mockReset();
    vi.stubEnv("NEXT_PUBLIC_ENABLE_BACKEND_SYNC", "true");
    testPathname.mockReturnValue("/create/community-save");
    replace.mockReset();
    vi.mocked(loadServerDraft)
      .mockReset()
      .mockResolvedValue({ ok: true, draft: null });
    vi.mocked(saveDraftToServer).mockReset().mockResolvedValue({ ok: true });
    vi.mocked(fetchAuthSession)
      .mockReset()
      .mockResolvedValue({ user: sessionUser });
    vi.mocked(clearPendingCommunityAvatarFile).mockClear();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    testPathname.mockReset().mockReturnValue("/");
  });

  it("uploads the staged logo before clearing the anonymous draft", async () => {
    let draftStillPresent = false;
    vi.mocked(flushPendingCommunityAvatar).mockImplementation(async () => {
      draftStillPresent =
        localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY) != null;
      return { status: "uploaded", url: "/api/uploads/from-guest" };
    });

    render(
      <>
        <PostLoginDraftTransfer
          sessionUser={{ id: "user-1", email: "maya@example.com" }}
        />
        <StateProbe />
      </>,
    );

    await waitFor(() => {
      expect(screen.getByTestId("avatar")).toHaveTextContent(
        "/api/uploads/from-guest",
      );
    });
    expect(flushPendingCommunityAvatar).toHaveBeenCalledWith(sessionUser.id);
    expect(draftStillPresent).toBe(true);
    expect(localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY)).toBeNull();
    expect(saveDraftToServer).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "Garden Club",
        communityAvatarUrl: "/api/uploads/from-guest",
      }),
      sessionUser.id,
    );
    expect(clearPendingCommunityAvatarFile).toHaveBeenCalled();
  });

  it("keeps the staged file when the upload fails", async () => {
    vi.mocked(flushPendingCommunityAvatar).mockResolvedValue({
      status: "failed",
    });

    render(
      <>
        <PostLoginDraftTransfer
          sessionUser={{ id: "user-1", email: "maya@example.com" }}
        />
        <StateProbe />
      </>,
    );

    await waitFor(() => {
      expect(screen.getByTestId("title")).toHaveTextContent("Garden Club");
    });
    expect(clearPendingCommunityAvatarFile).not.toHaveBeenCalled();
    expect(screen.getByTestId("avatar")).toHaveTextContent("");
  });

  it("leaves a Rule another tab opened during the upload alone", async () => {
    const opened = JSON.stringify({ title: "Oak Street Garden" });
    vi.mocked(flushPendingCommunityAvatar).mockImplementation(async () => {
      localStorage.setItem(CREATE_FLOW_ANONYMOUS_KEY, opened);
      startNextLogoDraft();
      return { status: "none" };
    });
    render(
      <>
        <PostLoginDraftTransfer sessionUser={sessionUser} />
        <StateProbe />
      </>,
    );

    await waitFor(() =>
      expect(replace).toHaveBeenCalledWith("/create/community-save"),
    );
    // Saved now, a draft deleted by Start a new Rule would come back.
    expect(saveDraftToServer).not.toHaveBeenCalled();
    expect(localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY)).toBe(opened);
    expect(clearPendingCommunityAvatarFile).not.toHaveBeenCalled();
    expect(screen.getByTestId("title")).not.toHaveTextContent("Garden Club");
  });

  describe("which draft wins", () => {
    const storedDraft = () =>
      JSON.parse(localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY) ?? "null");
    const hasFlag = () =>
      localStorage.getItem(CREATE_FLOW_TRANSFER_PENDING_KEY) != null;
    const accountHolds = (draft: CreateFlowState) =>
      vi.mocked(loadServerDraft).mockResolvedValue({ ok: true, draft });

    function renderTransfer() {
      return render(
        <>
          <PostLoginDraftTransfer sessionUser={sessionUser} />
          <StateProbe />
        </>,
      );
    }

    beforeEach(() => {
      vi.mocked(flushPendingCommunityAvatar).mockResolvedValue({
        status: "none",
      });
    });

    it("saves the browser draft as it is, without bringing back answers removed since the link was sent", async () => {
      accountHolds({ title: "Garden Club", summary: "Removed since" });
      renderTransfer();

      await waitFor(() =>
        expect(replace).toHaveBeenCalledWith("/create/community-save"),
      );
      expect(saveDraftToServer).toHaveBeenCalledTimes(1);
      expect(
        vi.mocked(saveDraftToServer).mock.calls[0]?.[0],
      ).not.toHaveProperty("summary");
      expect(screen.getByTestId("summary")).toHaveTextContent("");
      expect(hasFlag()).toBe(false);
    });

    it("leaves the agreement words a person chose to keep in this browser", async () => {
      const copy: MethodCardWorkingCopy = {
        group: "communication",
        cardId: "signal",
        name: "Signal",
        summary: "",
        details: {
          corePrinciple: "New principle",
          logisticsAdmin: "",
          codeOfConduct: "",
        },
        addedParts: [],
        visitedPartIds: [],
      };
      keepCopy(undefined, copy);
      renderTransfer();

      await waitFor(() => expect(replace).toHaveBeenCalled());
      expect(storedDraft()).toBeNull();
      expect(readKeptCopies(undefined, "communication")).toEqual([copy]);
    });

    it("keeps the draft, the flag and the link marker when the save fails, and never shows server text", async () => {
      vi.mocked(saveDraftToServer).mockResolvedValue({
        ok: false,
        status: 503,
        message: "Database is not configured (CLOUDRON_POSTGRESQL_URL).",
      });
      renderTransfer();

      expect(
        await screen.findByText(messages.create.topNav.draftSaveBannerTitle),
      ).toBeInTheDocument();
      expect(
        screen.getByText(messages.create.topNav.draftSaveBannerDescription),
      ).toBeInTheDocument();
      expect(screen.queryByText(/CLOUDRON/)).not.toBeInTheDocument();
      expect(storedDraft()).toEqual({ title: "Garden Club" });
      expect(hasFlag()).toBe(true);
      expect(replace).not.toHaveBeenCalled();
    });

    it("tries again on the next step after a failed save, and clears the message once it works", async () => {
      vi.mocked(saveDraftToServer).mockResolvedValueOnce({
        ok: false,
        message: "offline",
      });
      const { rerender } = renderTransfer();
      await screen.findByText(messages.create.topNav.draftSaveBannerTitle);

      testPathname.mockReturnValue("/create/review");
      rerender(
        <>
          <PostLoginDraftTransfer sessionUser={sessionUser} />
          <StateProbe />
        </>,
      );

      await waitFor(() =>
        expect(replace).toHaveBeenCalledWith("/create/review"),
      );
      expect(saveDraftToServer).toHaveBeenCalledTimes(2);
      expect(
        screen.queryByText(messages.create.topNav.draftSaveBannerTitle),
      ).not.toBeInTheDocument();
      expect(hasFlag()).toBe(false);
    });

    it("keeps answers given while the save is on its way", async () => {
      let finish: (_result: { ok: true }) => void = () => {};
      vi.mocked(saveDraftToServer).mockReturnValue(
        new Promise((resolve) => {
          finish = resolve;
        }),
      );
      renderTransfer();
      await waitFor(() => expect(saveDraftToServer).toHaveBeenCalled());

      fireEvent.click(screen.getByRole("button", { name: "type" }));
      finish({ ok: true });

      await waitFor(() =>
        expect(screen.getByTestId("title")).toHaveTextContent("Garden Club"),
      );
      expect(screen.getByTestId("summary")).toHaveTextContent(
        "Typed meanwhile",
      );
    });

    it.each([
      ["and starts typing", true, true],
      ["and types nothing", false, true],
      ["and starts typing, after a link without a stored flag", true, false],
    ])(
      "does not bring back a draft someone deletes during the save %s",
      async (_name, types, hasStoredFlag) => {
        if (!hasStoredFlag) {
          localStorage.removeItem(CREATE_FLOW_TRANSFER_PENDING_KEY);
        }
        let finish: (_result: { ok: true }) => void = () => {};
        vi.mocked(saveDraftToServer).mockReturnValue(
          new Promise((resolve) => {
            finish = resolve;
          }),
        );
        renderTransfer();
        await waitFor(() => expect(saveDraftToServer).toHaveBeenCalled());

        fireEvent.click(screen.getByRole("button", { name: "start over" }));
        if (types)
          fireEvent.click(screen.getByRole("button", { name: "type" }));
        finish({ ok: true });

        // The link's marker would keep the account's draft from ever loading.
        await waitFor(() =>
          expect(replace).toHaveBeenCalledWith("/create/community-save"),
        );
        expect(screen.getByTestId("title")).toHaveTextContent("");
        expect(screen.getByTestId("summary")).toHaveTextContent(
          types ? "Typed meanwhile" : "",
        );
      },
    );

    it("does not save a draft someone deletes while its logo uploads", async () => {
      let finish: (_result: { status: "none" }) => void = () => {};
      vi.mocked(flushPendingCommunityAvatar).mockReturnValue(
        new Promise((resolve) => {
          finish = resolve;
        }),
      );
      renderTransfer();
      await waitFor(() =>
        expect(flushPendingCommunityAvatar).toHaveBeenCalled(),
      );

      fireEvent.click(screen.getByRole("button", { name: "start over" }));
      finish({ status: "none" });

      await waitFor(() => expect(replace).toHaveBeenCalled());
      expect(saveDraftToServer).not.toHaveBeenCalled();
      expect(screen.getByTestId("title")).toHaveTextContent("");
    });

    it("finishes the transfer when the person moves to the next step during the save", async () => {
      let finish: (_result: { ok: true }) => void = () => {};
      vi.mocked(saveDraftToServer).mockReturnValue(
        new Promise((resolve) => {
          finish = resolve;
        }),
      );
      const { rerender } = renderTransfer();
      await waitFor(() => expect(saveDraftToServer).toHaveBeenCalled());

      testPathname.mockReturnValue("/create/review");
      rerender(
        <>
          <PostLoginDraftTransfer sessionUser={sessionUser} />
          <StateProbe />
        </>,
      );
      finish({ ok: true });

      await waitFor(() =>
        expect(replace).toHaveBeenCalledWith("/create/review"),
      );
      expect(saveDraftToServer).toHaveBeenCalledTimes(1);
      expect(hasFlag()).toBe(false);
    });

    it.each([
      ["no link of its own", null, "syncDraft=1&draftSave=save-1"],
      ["a link for another draft", "save-2", "syncDraft=1&draftSave=save-1"],
      [
        "a flag from before links had an id",
        "1",
        "syncDraft=1&draftSave=save-1",
      ],
      ["an old flag and an old link", "1", "syncDraft=1"],
      ["an old flag and a link that copies it", "1", "syncDraft=1&draftSave=1"],
      ["its own link and an old one opened", "save-1", "syncDraft=1"],
    ])(
      "keeps both drafts when the browser holds a different one and waits for %s",
      async (_label, flag, query) => {
        localStorage.removeItem(CREATE_FLOW_TRANSFER_PENDING_KEY);
        if (flag) localStorage.setItem(CREATE_FLOW_TRANSFER_PENDING_KEY, flag);
        mockSearchParams(query);
        accountHolds({ title: "Tenants Union" });
        renderTransfer();

        await waitFor(() => expect(replace).toHaveBeenCalledWith("/profile"));
        expect(loadServerDraft).toHaveBeenCalledWith(sessionUser.id);
        expect(saveDraftToServer).not.toHaveBeenCalled();
        expect(storedDraft()).toEqual({ title: "Garden Club" });
      },
    );

    it("saves edits made after the link was asked for, without asking the account first", async () => {
      localStorage.setItem(
        CREATE_FLOW_ANONYMOUS_KEY,
        JSON.stringify({ title: "Garden Club", summary: "Written since" }),
      );
      accountHolds({ title: "Garden Club" });
      renderTransfer();

      await waitFor(() =>
        expect(replace).toHaveBeenCalledWith("/create/community-save"),
      );
      expect(loadServerDraft).not.toHaveBeenCalled();
      expect(saveDraftToServer).toHaveBeenCalledWith(
        expect.objectContaining({
          title: "Garden Club",
          summary: "Written since",
        }),
        sessionUser.id,
      );
      expect(screen.getByTestId("summary")).toHaveTextContent("Written since");
    });

    describe("the step it opens", () => {
      const leftOn = (currentStep: string) =>
        localStorage.setItem(
          CREATE_FLOW_ANONYMOUS_KEY,
          JSON.stringify({ title: "Garden Club", currentStep }),
        );
      const moved = () =>
        replace.mock.calls.map(([to]) => String(to).split("?")[0]);

      beforeEach(() => {
        testPathname.mockReturnValue("/create/review");
      });

      it("is the last one reached in the browser that asked for the link", async () => {
        leftOn("communication-methods");
        renderTransfer();

        // With the marker, so a save that fails can be tried again there.
        expect(replace.mock.calls[0]?.[0]).toBe(
          "/create/communication-methods?syncDraft=1&draftSave=save-1",
        );
        await waitFor(() =>
          expect(replace).toHaveBeenLastCalledWith(
            "/create/communication-methods",
          ),
        );
        expect(saveDraftToServer).toHaveBeenCalledWith(
          expect.objectContaining({ currentStep: "communication-methods" }),
          sessionUser.id,
        );
      });

      it.each(["community-name", "community-save", "review"])(
        "stays Here is your community for a draft left on %s",
        async (step) => {
          leftOn(step);
          renderTransfer();

          await waitFor(() => expect(hasFlag()).toBe(false));
          expect(moved()).toEqual(["/create/review"]);
          expect(saveDraftToServer).toHaveBeenCalledWith(
            expect.objectContaining({ currentStep: "review" }),
            sessionUser.id,
          );
        },
      );

      it("stays Here is your community in another browser", async () => {
        localStorage.clear();
        accountHolds({
          title: "Garden Club",
          currentStep: "communication-methods",
        });
        renderTransfer();

        await waitFor(() =>
          expect(screen.getByTestId("title")).toHaveTextContent("Garden Club"),
        );
        expect(moved()).toEqual(["/create/review"]);
      });

      it("stays Here is your community when the browser waits for another link", async () => {
        leftOn("communication-methods");
        localStorage.setItem(CREATE_FLOW_TRANSFER_PENDING_KEY, "save-2");
        renderTransfer();

        await waitFor(() => expect(hasFlag()).toBe(false));
        expect(moved()).toEqual(["/create/review"]);
      });

      it("does not pull back someone who opened another step before that page came", async () => {
        leftOn("communication-methods");
        let finish: (_result: { ok: true }) => void = () => {};
        vi.mocked(saveDraftToServer).mockReturnValue(
          new Promise((resolve) => {
            finish = resolve;
          }),
        );
        const { rerender } = renderTransfer();
        await waitFor(() => expect(saveDraftToServer).toHaveBeenCalled());

        testPathname.mockReturnValue("/create/core-values");
        rerender(
          <>
            <PostLoginDraftTransfer sessionUser={sessionUser} />
            <StateProbe />
          </>,
        );
        finish({ ok: true });

        await waitFor(() =>
          expect(replace).toHaveBeenLastCalledWith("/create/core-values"),
        );
      });
    });

    it("remembers which save the account now holds, not the one from before", async () => {
      localStorage.setItem(
        CREATE_FLOW_ANONYMOUS_KEY,
        JSON.stringify({
          title: "Garden Club",
          serverDraftRevision: "2026-01-01T00:00:00.000Z",
        }),
      );
      const revision = "2026-01-02T00:00:00.000Z";
      vi.mocked(saveDraftToServer).mockResolvedValue({ ok: true, revision });
      renderTransfer();

      await waitFor(() =>
        expect(screen.getByTestId("revision")).toHaveTextContent(revision),
      );
    });

    describe("the save it may replace", () => {
      const LINK_SAVE = "2026-01-02T00:00:00.000Z";
      const sent = () => vi.mocked(saveDraftToServer).mock.calls[0]?.[0];

      beforeEach(() =>
        mockSearchParams(
          `syncDraft=1&draftSave=save-1&draftRevision=${LINK_SAVE}`,
        ),
      );

      it("is the one the link just made, and the address forgets it", async () => {
        renderTransfer();
        await waitFor(() =>
          expect(replace).toHaveBeenCalledWith("/create/community-save"),
        );
        expect(sent()?.serverDraftRevision).toBe(LINK_SAVE);
      });

      it("is not the link's when the browser waits for another link", async () => {
        localStorage.setItem(CREATE_FLOW_TRANSFER_PENDING_KEY, "save-2");
        accountHolds({ title: "Garden Club", serverDraftRevision: "read" });
        renderTransfer();
        await waitFor(() => expect(saveDraftToServer).toHaveBeenCalled());
        expect(sent()?.serverDraftRevision).toBe("read");
      });

      it("stays known after a failed save, for Save and exit", async () => {
        vi.mocked(saveDraftToServer).mockResolvedValue({
          ok: false,
          message: "offline",
        });
        renderTransfer();
        await waitFor(() =>
          expect(screen.getByTestId("revision")).toHaveTextContent(LINK_SAVE),
        );
      });

      it.each([
        ["failed", {}],
        ["met another draft", { anotherDraft: "2026-01-03T00:00:00.000Z" }],
      ])(
        "stays off a Rule opened during a save that %s",
        async (_case, answer) => {
          vi.mocked(saveDraftToServer).mockImplementation(async () => {
            startNextLogoDraft();
            return { ok: false, message: "Not saved", ...answer };
          });
          renderTransfer();
          await waitFor(() =>
            expect(replace).toHaveBeenCalledWith("/create/community-save"),
          );
          expect(replace).not.toHaveBeenCalledWith("/profile");
          expect(screen.getByTestId("revision")).toBeEmptyDOMElement();
          expect(
            screen.queryByText(messages.create.topNav.draftSaveBannerTitle),
          ).not.toBeInTheDocument();
        },
      );

      it("keeps both drafts when another device saved since", async () => {
        vi.mocked(saveDraftToServer).mockResolvedValue({
          ok: false,
          message: "Another draft",
          status: 409,
          anotherDraft: "2026-01-03T00:00:00.000Z",
        });
        renderTransfer();
        await waitFor(() => expect(replace).toHaveBeenCalledWith("/profile"));
        expect(saveDraftToServer).toHaveBeenCalledTimes(1);
        expect(storedDraft()).toEqual({ title: "Garden Club" });
        expect(hasFlag()).toBe(false);
        expect(
          screen.queryByText(messages.create.topNav.draftSaveBannerTitle),
        ).not.toBeInTheDocument();
      });
    });

    describe("the words that wait for a draft on the account", () => {
      const waiting = `saved for ${sessionUser.id}`;
      const finished = () =>
        waitFor(() =>
          expect(replace).toHaveBeenCalledWith("/create/community-save"),
        );

      beforeEach(() => {
        keepWordsOf("r1");
        keepWordsSavedFor(sessionUser.id);
      });

      it("come back with it on a page that has no draft", async () => {
        localStorage.removeItem(CREATE_FLOW_ANONYMOUS_KEY);
        accountHolds({ title: "Tenants Union" });
        renderTransfer();
        await finished();
        expect(screen.getByTestId("title")).toHaveTextContent("Tenants Union");
        expect(ownersOfKeptWords()).toEqual(["r1", "draft"]);
      });

      it("go when the account has no draft", async () => {
        localStorage.removeItem(CREATE_FLOW_ANONYMOUS_KEY);
        renderTransfer();
        await finished();
        expect(ownersOfKeptWords()).toEqual(["r1"]);
      });

      it("go when this browser's new draft takes its place", async () => {
        keepWordsOf(undefined);
        renderTransfer();
        await finished();
        expect(saveDraftToServer).toHaveBeenCalled();
        expect(ownersOfKeptWords()).toEqual(["r1", "draft"]);
      });

      it("come back when this browser saves a newer version of it", async () => {
        localStorage.setItem(
          CREATE_FLOW_ANONYMOUS_KEY,
          JSON.stringify({ title: "Garden Club", serverDraftRevision: "one" }),
        );
        renderTransfer();
        await finished();
        expect(ownersOfKeptWords()).toEqual(["r1", "draft"]);
      });

      it.each<[string, () => void]>([
        [
          "the save failed",
          () =>
            vi
              .mocked(saveDraftToServer)
              .mockResolvedValue({ ok: false, message: "offline" }),
        ],
        [
          "another device saved a draft since",
          () =>
            vi.mocked(saveDraftToServer).mockResolvedValue({
              ok: false,
              message: "",
              anotherDraft: "two",
            }),
        ],
      ])("still wait when %s", async (_what, arrange) => {
        arrange();
        renderTransfer();
        await waitFor(() => expect(saveDraftToServer).toHaveBeenCalled());
        await waitFor(() =>
          expect(
            screen.queryByText(messages.create.topNav.draftSaveBannerTitle) ??
              replace.mock.calls[0],
          ).toBeTruthy(),
        );
        expect(ownersOfKeptWords()).toEqual(["r1", waiting]);
      });

      it.each<[string, () => void]>([
        [
          "the account cannot be read",
          () => vi.mocked(loadServerDraft).mockResolvedValue({ ok: false }),
        ],
        [
          "the login has ended",
          () =>
            vi
              .mocked(loadServerDraft)
              .mockResolvedValue({ ok: false, loggedOut: true }),
        ],
        [
          "another person has logged in",
          () =>
            vi.mocked(fetchAuthSession).mockResolvedValue({
              user: { id: "user-2", email: "ro@example.org" },
            }),
        ],
      ])("still wait when %s", async (_what, arrange) => {
        localStorage.removeItem(CREATE_FLOW_ANONYMOUS_KEY);
        arrange();
        renderTransfer();
        await waitFor(() => expect(replace).toHaveBeenCalled());
        expect(ownersOfKeptWords()).toEqual(["r1", waiting]);
      });

      it("stay out of the draft another person brings into their account", async () => {
        localStorage.clear();
        keepWordsSavedFor("user-2");
        localStorage.setItem(
          CREATE_FLOW_ANONYMOUS_KEY,
          JSON.stringify({ title: "Garden Club" }),
        );
        localStorage.setItem(CREATE_FLOW_TRANSFER_PENDING_KEY, "save-1");
        renderTransfer();
        await finished();
        expect(ownersOfKeptWords()).toEqual(["saved for user-2"]);
      });
    });

    it("saves the same draft even when the flag names no link", async () => {
      localStorage.setItem(CREATE_FLOW_TRANSFER_PENDING_KEY, "1");
      accountHolds({ title: "Garden Club" });
      renderTransfer();

      await waitFor(() =>
        expect(replace).toHaveBeenCalledWith("/create/community-save"),
      );
      expect(hasFlag()).toBe(false);
    });

    it("does not replace a different account draft after a login that carried no draft", async () => {
      mockSearchParams("");
      accountHolds({ title: "Tenants Union" });
      renderTransfer();

      await waitFor(() => expect(hasFlag()).toBe(false));
      expect(saveDraftToServer).not.toHaveBeenCalled();
      expect(replace).not.toHaveBeenCalled();
      expect(storedDraft()).toEqual({ title: "Garden Club" });
    });

    it("moves the browser draft into an account that has none after such a login", async () => {
      mockSearchParams("");
      renderTransfer();

      await waitFor(() => expect(saveDraftToServer).toHaveBeenCalledTimes(1));
      await waitFor(() => expect(hasFlag()).toBe(false));
      expect(screen.getByTestId("title")).toHaveTextContent("Garden Club");
    });

    it("opens the account draft on a device that has none, even with sync off", async () => {
      vi.stubEnv("NEXT_PUBLIC_ENABLE_BACKEND_SYNC", "false");
      localStorage.clear();
      accountHolds({ title: "Tenants Union" });
      renderTransfer();

      await waitFor(() =>
        expect(screen.getByTestId("title")).toHaveTextContent("Tenants Union"),
      );
      expect(saveDraftToServer).not.toHaveBeenCalled();
      expect(flushPendingCommunityAvatar).not.toHaveBeenCalled();
      expect(replace).toHaveBeenCalledWith("/create/community-save");
    });

    it("keeps the account's picks under those made while it was on its way", async () => {
      localStorage.clear();
      let arrive = (_draft: CreateFlowState) => {};
      vi.mocked(loadServerDraft).mockReturnValue(
        new Promise((resolve) => {
          arrive = (draft) => resolve({ ok: true, draft });
        }),
      );
      renderTransfer();
      await waitFor(() => expect(loadServerDraft).toHaveBeenCalled());
      fireEvent.click(screen.getByRole("button", { name: "type" }));
      arrive({ title: "Tenants Union", summary: "Saved before" });

      await waitFor(() =>
        expect(screen.getByTestId("title")).toHaveTextContent("Tenants Union"),
      );
      expect(screen.getByTestId("summary")).toHaveTextContent(
        "Typed meanwhile",
      );
      expect(saveDraftToServer).not.toHaveBeenCalled();
    });

    it("leaves no moment where the draft counts as read and is not on the page", async () => {
      localStorage.clear();
      accountHolds({ title: "Tenants Union" });
      let titleOnceRead: string | null = null;
      const removeItem = Storage.prototype.removeItem;
      const spy = vi
        .spyOn(Storage.prototype, "removeItem")
        .mockImplementation(function (this: Storage, key) {
          removeItem.call(this, key);
          if (key !== "create-flow-account-draft-unread") return;
          queueMicrotask(() => {
            titleOnceRead ??= screen.getByTestId("title").textContent;
          });
        });
      renderTransfer();
      await waitFor(() => expect(titleOnceRead).not.toBeNull());
      spy.mockRestore();

      expect(titleOnceRead).toBe("Tenants Union");
    });

    it("does not save words typed before the account's draft was read over it", async () => {
      markAccountDraftUnread(sessionUser.id);
      accountHolds({ title: "Tenants Union" });
      renderTransfer();

      await waitFor(() => expect(replace).toHaveBeenCalledWith("/profile"));
      expect(saveDraftToServer).not.toHaveBeenCalled();
      expect(storedDraft()).toEqual({ title: "Garden Club" });
    });

    it("goes to Profile, which reports the failure, when the account draft cannot be read", async () => {
      localStorage.clear();
      vi.mocked(loadServerDraft).mockResolvedValue({ ok: false });
      renderTransfer();

      await waitFor(() => expect(replace).toHaveBeenCalledWith("/profile"));
      expect(saveDraftToServer).not.toHaveBeenCalled();
    });

    it("drops the link marker when there is no draft anywhere", async () => {
      localStorage.clear();
      renderTransfer();

      await waitFor(() =>
        expect(replace).toHaveBeenCalledWith("/create/community-save"),
      );
      expect(saveDraftToServer).not.toHaveBeenCalled();
    });
  });
});
