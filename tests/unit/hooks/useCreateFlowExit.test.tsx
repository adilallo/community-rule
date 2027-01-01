import { renderHook, act } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import type { CreateFlowState } from "../../../app/(app)/create/types";
import {
  keepCopy,
  keepValue,
  saveCardWordsFor,
  writeOpenCard,
} from "../../../app/(app)/create/utils/openCardStorage";
import type { MethodCardWorkingCopy } from "../../../lib/create/methodCardWorkingCopy";
import { publishedRuleVersion } from "../../../lib/create/publishedRuleVersion";
import messages from "../../../messages/en/index";
import { BOULDER_COLORADO } from "../../fixtures/places";
import {
  keepWordsOf,
  keepWordsSavedFor,
  ownersOfKeptWords,
} from "../../utils/keptWords";
import { ruleIsUnchanged } from "../../utils/ruleSaveCheck";

const deleteServerDraft = vi.fn();
const loadServerDraft = vi.fn();
const saveDraftToServer = vi.fn();
const updatePublishedRule = vi.fn();
const fetchRuleStakeholders = vi.fn();
const deleteRuleStakeholder = vi.fn();
const addRuleStakeholder = vi.fn();
const fetchAuthSession = vi.fn();
const pendingLogo = vi.fn(
  async (
    state: CreateFlowState,
  ): Promise<
    { ok: true; state: CreateFlowState } | { ok: false; reason: "logged_out" }
  > => ({ ok: true, state }),
);

vi.mock("../../../lib/create/flushPendingCommunityAvatar", () => ({
  stateWithPendingCommunityAvatar: (state: CreateFlowState) =>
    pendingLogo(state),
}));

vi.mock("../../../lib/create/buildPublishPayload", () => ({
  buildPublishPayload: vi.fn(() => ({
    ok: true as const,
    title: "T",
    summary: "S",
    document: {},
  })),
}));

vi.mock("../../../lib/create/api", () => ({
  deleteServerDraft: (...args: unknown[]) => deleteServerDraft(...args),
  loadServerDraft: (...args: unknown[]) => loadServerDraft(...args),
  saveDraftToServer: (...args: unknown[]) => saveDraftToServer(...args),
  updatePublishedRule: (...args: unknown[]) => updatePublishedRule(...args),
  fetchRuleStakeholders: (...args: unknown[]) => fetchRuleStakeholders(...args),
  deleteRuleStakeholder: (...args: unknown[]) => deleteRuleStakeholder(...args),
  addRuleStakeholder: (...args: unknown[]) => addRuleStakeholder(...args),
  fetchAuthSession: () => fetchAuthSession(),
}));

const readLastPublishedRule = vi.fn();
const writeLastPublishedRule = vi.fn();
vi.mock("../../../lib/create/lastPublishedRule", () => ({
  readLastPublishedRule: () => readLastPublishedRule(),
  writeLastPublishedRule: (...args: unknown[]) =>
    writeLastPublishedRule(...args),
}));

async function loadExitHook() {
  return import("../../../app/(app)/create/hooks/useCreateFlowExit");
}

describe("useCreateFlowExit", () => {
  const router = { push: vi.fn() };
  const clearState = vi.fn();
  const updateState = vi.fn();
  const requestConfirm = vi.fn();
  const user = { id: "u1", email: "a@b.c" };

  beforeEach(async () => {
    vi.resetModules();
    vi.unstubAllEnvs();
    vi.stubEnv("NEXT_PUBLIC_ENABLE_BACKEND_SYNC", "true");
    localStorage.clear();
    deleteServerDraft.mockReset();
    loadServerDraft.mockReset();
    saveDraftToServer.mockReset();
    updatePublishedRule.mockReset();
    fetchRuleStakeholders.mockReset();
    deleteRuleStakeholder.mockReset();
    addRuleStakeholder.mockReset();
    fetchAuthSession.mockReset();
    fetchAuthSession.mockResolvedValue({ user: { id: "u1" } });
    readLastPublishedRule.mockReset();
    readLastPublishedRule.mockReturnValue(null);
    writeLastPublishedRule.mockReset();
    sessionStorage.clear();
    router.push.mockReset();
    clearState.mockReset();
    updateState.mockReset();
    requestConfirm.mockReset();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("does not delete the server draft after updating a published rule (preserves other in-progress work)", async () => {
    updatePublishedRule.mockResolvedValue({ ok: true as const });

    const { useCreateFlowExit } = await loadExitHook();

    const state: CreateFlowState = {
      editingPublishedRuleId: "rule-1",
      cardsKeepingStoredWords: {},
    };

    const { result } = renderHook(() =>
      useCreateFlowExit({
        checkBeforeSave: ruleIsUnchanged,
        state,
        currentStep: "edit-rule",
        clearState,
        updateState,
        requestConfirm,
        router,
        user,
      }),
    );

    await act(async () => {
      await result.current();
    });

    expect(updatePublishedRule).toHaveBeenCalledWith(
      "rule-1",
      expect.objectContaining({ title: "T" }),
    );
    expect(deleteServerDraft).not.toHaveBeenCalled();
    expect(router.push).toHaveBeenCalledWith("/");
  });

  it("marks the kept agreement as changed when the edit changed the Rule", async () => {
    updatePublishedRule.mockResolvedValue({
      ok: true as const,
      agreementChanged: true,
    });
    const agreement = {
      recorded: true,
      date: "25 April 2027",
      how: null,
      changed: false,
    };
    readLastPublishedRule.mockReturnValue({ id: "rule-1", agreement });
    const { useCreateFlowExit } = await loadExitHook();
    const { result } = renderHook(() =>
      useCreateFlowExit({
        checkBeforeSave: ruleIsUnchanged,
        state: {
          editingPublishedRuleId: "rule-1",
          cardsKeepingStoredWords: {},
        },
        currentStep: "edit-rule",
        clearState,
        updateState,
        requestConfirm,
        router,
        user,
      }),
    );

    await act(async () => {
      await result.current();
    });

    expect(writeLastPublishedRule).toHaveBeenCalledWith(
      expect.objectContaining({ agreement: { ...agreement, changed: true } }),
    );
  });

  it("sends the picked place beside the changed Rule", async () => {
    updatePublishedRule.mockResolvedValue({ ok: true as const });
    const { buildPublishPayload } =
      await import("../../../lib/create/buildPublishPayload");
    vi.mocked(buildPublishPayload).mockReturnValueOnce({
      ok: true,
      title: "T",
      document: {},
      communityPlace: BOULDER_COLORADO,
    });
    const { useCreateFlowExit } = await loadExitHook();
    const { result } = renderHook(() =>
      useCreateFlowExit({
        checkBeforeSave: ruleIsUnchanged,
        state: {
          editingPublishedRuleId: "rule-1",
          cardsKeepingStoredWords: {},
        },
        currentStep: "edit-rule",
        clearState,
        updateState,
        requestConfirm,
        router,
        user,
      }),
    );
    await act(async () => {
      await result.current();
    });

    expect(updatePublishedRule).toHaveBeenCalledWith(
      "rule-1",
      expect.objectContaining({
        document: {},
        communityPlace: BOULDER_COLORADO,
      }),
    );
  });

  it.each([
    [
      "deletes the account's draft an edit came from once the Rule is saved",
      true,
    ],
    ["keeps that draft when the Rule was not saved", false],
  ])("%s", async (_name, isSaved) => {
    updatePublishedRule.mockResolvedValue(
      isSaved ? { ok: true } : { ok: false, error: "x", status: 503 },
    );
    deleteServerDraft.mockResolvedValue(true);
    const savedAt = "2026-12-20T10:00:00.000Z";
    const { useCreateFlowExit } = await loadExitHook();
    const { result } = renderHook(() =>
      useCreateFlowExit({
        checkBeforeSave: ruleIsUnchanged,
        state: {
          editingPublishedRuleId: "rule-1",
          cardsKeepingStoredWords: {},
          serverDraftRevision: savedAt,
        },
        currentStep: "edit-rule",
        clearState,
        updateState,
        requestConfirm,
        router,
        user,
      }),
    );
    await act(async () => {
      await result.current();
    });

    expect(deleteServerDraft.mock.calls).toEqual(
      isSaved ? [[savedAt, user.id]] : [],
    );
    expect(router.push).toHaveBeenCalledTimes(isSaved ? 1 : 0);
  });

  it("stays and names the agreement whose file is gone", async () => {
    const { buildPublishPayload } =
      await import("../../../lib/create/buildPublishPayload");
    const address = "/api/uploads/22222222-2222-4222-8222-222222222222";
    vi.mocked(buildPublishPayload).mockReturnValueOnce({
      ok: true,
      title: "T",
      document: {
        methodSelections: {
          membership: [{ id: "own", label: "Shared shelf" }],
        },
        customMethodCardFieldBlocksById: { own: [{ assetUrl: address }] },
      },
    });
    updatePublishedRule.mockResolvedValue({
      ok: false,
      error: "x",
      status: 422,
      missingFiles: [address],
    });
    const setDraftSaveBannerMessage = vi.fn();
    const { useCreateFlowExit } = await loadExitHook();
    const { result } = renderHook(() =>
      useCreateFlowExit({
        checkBeforeSave: ruleIsUnchanged,
        state: {
          editingPublishedRuleId: "rule-1",
          cardsKeepingStoredWords: {},
        },
        currentStep: "edit-rule",
        clearState,
        updateState,
        requestConfirm,
        router,
        user,
        setDraftSaveBannerMessage,
      }),
    );
    await act(async () => {
      await result.current();
    });

    expect(setDraftSaveBannerMessage).toHaveBeenCalledWith(
      "A file in Shared shelf is no longer here. Add it again.",
    );
    expect(clearState).not.toHaveBeenCalled();
    expect(router.push).not.toHaveBeenCalled();
  });

  it("does not PUT an empty remnant over a saved server draft", async () => {
    saveDraftToServer.mockResolvedValue({ ok: true as const });

    const { useCreateFlowExit } = await loadExitHook();

    const { result } = renderHook(() =>
      useCreateFlowExit({
        checkBeforeSave: ruleIsUnchanged,
        state: {
          currentStep: "final-review",
          previewSurfaceColor: "hsl(12, 50%, 80%)",
        },
        currentStep: "final-review",
        clearState,
        updateState,
        requestConfirm,
        router,
        user,
      }),
    );

    await act(async () => {
      await result.current();
    });

    expect(saveDraftToServer).not.toHaveBeenCalled();
    expect(clearState).toHaveBeenCalled();
    expect(router.push).toHaveBeenCalledWith("/");
  });

  describe("keeping the person's answers", () => {
    const draft: CreateFlowState = {
      title: "Maple Court",
      communityContext: "Twelve flats around one yard.",
    };
    const saveFailed = messages.create.topNav.draftSaveBannerDescription;

    async function exitWith(state: CreateFlowState) {
      const setDraftSaveBannerMessage = vi.fn();
      const { useCreateFlowExit } = await loadExitHook();
      const { result } = renderHook(() =>
        useCreateFlowExit({
          checkBeforeSave: ruleIsUnchanged,
          state,
          currentStep: "community-structure",
          clearState,
          updateState,
          requestConfirm,
          router,
          user,
          setDraftSaveBannerMessage,
        }),
      );
      await act(async () => {
        await result.current();
      });
      return setDraftSaveBannerMessage;
    }

    it("forgets the answers from before once the new ones are saved, and not when that fails", async () => {
      const visit =
        await import("../../../app/(app)/create/utils/communityCardVisit");
      visit.startCommunityCardVisit("community-name", { title: "Oak Court" });
      saveDraftToServer.mockResolvedValue({ ok: false as const });
      await exitWith(draft);
      expect(visit.readCommunityCardVisit()?.before.title).toBe("Oak Court");

      saveDraftToServer.mockResolvedValue({ ok: true as const });
      await exitWith(draft);
      expect(visit.readCommunityCardVisit()).toBeNull();
    });

    it("saves to the account with the current step, empties the browser copy and opens Profile", async () => {
      saveDraftToServer.mockResolvedValue({ ok: true as const });
      await exitWith(draft);

      expect(saveDraftToServer).toHaveBeenCalledWith(
        {
          ...draft,
          currentStep: "community-structure",
        },
        user.id,
      );
      expect(clearState).toHaveBeenCalledTimes(1);
      expect(router.push).toHaveBeenCalledWith("/profile");
    });

    describe("words kept on a card", () => {
      const savedBefore = { ...draft, serverDraftRevision: "one" };

      beforeEach(() => {
        keepWordsOf(undefined, "rule-1", "rule-2");
        keepWordsSavedFor("u1");
        keepWordsSavedFor("u2");
        saveDraftToServer.mockResolvedValue({ ok: true as const });
        updatePublishedRule.mockResolvedValue({ ok: true as const });
      });

      it("wait for the draft on this account once it is saved there", async () => {
        await exitWith(savedBefore);
        expect(ownersOfKeptWords().sort()).toEqual([
          "rule-1",
          "rule-2",
          "saved for u1",
          "saved for u1",
          "saved for u2",
        ]);
      });

      it("go with the edit of their own Rule only", async () => {
        await exitWith({
          editingPublishedRuleId: "rule-1",
          cardsKeepingStoredWords: {},
        });
        expect(updatePublishedRule).toHaveBeenCalled();
        expect(ownersOfKeptWords()).toEqual([
          "draft",
          "rule-2",
          "saved for u1",
          "saved for u2",
        ]);
      });

      it("stay when there is no draft to save", async () => {
        const before = ownersOfKeptWords();
        await exitWith({});
        expect(ownersOfKeptWords()).toEqual(before);
      });

      it("stay when nothing could be saved", async () => {
        const before = ownersOfKeptWords();
        saveDraftToServer.mockResolvedValue({ ok: false as const });
        await exitWith(draft);
        updatePublishedRule.mockResolvedValue({
          ok: false,
          error: "x",
          status: 401,
        });
        await exitWith({
          editingPublishedRuleId: "rule-1",
          cardsKeepingStoredWords: {},
        });
        expect(ownersOfKeptWords()).toEqual(before);
      });

      describe("of a draft that this one replaces on the account", () => {
        const replaceTheOther = async () => {
          saveDraftToServer
            .mockResolvedValueOnce({
              ok: false,
              message: "",
              anotherDraft: "two",
            })
            .mockResolvedValueOnce({ ok: true, revision: "three" });
          requestConfirm.mockResolvedValue(true);
          await exitWith(savedBefore);
        };

        it("go after a yes", async () => {
          await replaceTheOther();
          expect(router.push).toHaveBeenCalledWith("/profile");
          expect(ownersOfKeptWords().sort()).toEqual([
            "rule-1",
            "rule-2",
            "saved for u1",
            "saved for u2",
          ]);
        });

        it.each([
          ["another person", { user: { id: "u2" } }],
          ["nobody", { user: null }],
          ["nobody knows who", { user: null, failed: true }],
        ])("stay when %s is logged in by then", async (_name, session) => {
          const before = ownersOfKeptWords();
          fetchAuthSession.mockResolvedValue(session);
          await replaceTheOther();
          expect(ownersOfKeptWords()).toEqual(before);
          expect(router.push).not.toHaveBeenCalled();
        });
      });

      describe("that has words waiting for this account too", () => {
        const LOOKUP_FAILS = { user: null, failed: true };
        const words = (meaning: string) => ({
          details: { meaning, signals: "" },
          blocks: null,
        });
        const cardWith = (
          summary: string,
          cardId = "signal",
        ): MethodCardWorkingCopy => ({
          group: "communication",
          cardId,
          name: cardId,
          summary,
          details: { corePrinciple: "", logisticsAdmin: "", codeOfConduct: "" },
          addedParts: [],
          visitedPartIds: [],
        });
        const keepWaiting = () => {
          keepValue(undefined, "trust", words("Waiting value"));
          keepCopy(undefined, cardWith("Waiting card"));
          keepCopy(undefined, cardWith("Waiting alone", "slack"));
          saveCardWordsFor("u1");
        };
        const keepNew = () => {
          keepValue(undefined, "trust", words("New value"));
          keepCopy(undefined, cardWith("New card"));
        };
        const openNew = () => {
          const copy = cardWith("New open card");
          writeOpenCard({ place: "review", opened: copy, copy });
        };
        /** Every word this browser holds, and whose it is. */
        const allWords = () => {
          const read = (key: string) =>
            JSON.parse(localStorage.getItem(key) ?? "[]");
          const open = JSON.parse(
            sessionStorage.getItem("create-flow-open-card") ?? "null",
          );
          return [
            ...read("create-flow-kept-values").map(
              (value: { words: { details: { meaning: string } } }) => [
                value,
                value.words.details.meaning,
              ],
            ),
            ...read("create-flow-kept-cards").map(
              (card: { copy: MethodCardWorkingCopy }) => [
                card,
                card.copy.summary,
              ],
            ),
            ...(open ? [[{ savedFor: "open" }, open.copy.summary]] : []),
          ].map(([kept, text]) => `${kept.savedFor ?? "free"}: ${text}`);
        };

        beforeEach(() => {
          localStorage.clear();
          sessionStorage.clear();
        });

        /** `press` again after a render with what the hook wrote to the draft. */
        async function openPage(state: CreateFlowState) {
          const banner = vi.fn();
          const { useCreateFlowExit } = await loadExitHook();
          const { result, rerender } = renderHook(
            ({ shown }) =>
              useCreateFlowExit({
                checkBeforeSave: ruleIsUnchanged,
                state: shown,
                currentStep: "community-structure",
                clearState,
                updateState,
                requestConfirm,
                router,
                user,
                setDraftSaveBannerMessage: banner,
              }),
            { initialProps: { shown: state } },
          );
          let shown = state;
          updateState.mockImplementation((patch: Partial<CreateFlowState>) => {
            shown = { ...shown, ...patch };
          });
          const press = async () => {
            let outcome;
            await act(async () => {
              outcome = await result.current();
            });
            rerender({ shown });
            return outcome;
          };
          return { banner, press };
        }

        const expectToStay = (banner: ReturnType<typeof vi.fn>) => {
          expect(banner).toHaveBeenLastCalledWith(saveFailed);
          expect(clearState).not.toHaveBeenCalled();
          expect(router.push).not.toHaveBeenCalled();
        };

        const notTheirs: [string, object][] = [
          ["another person is logged in", { user: { id: "u2" } }],
          ["nobody is logged in", { user: null }],
          ["the lookup fails", LOOKUP_FAILS],
        ];

        describe.each([
          ["a new draft", draft],
          ["a draft saved before", savedBefore],
        ])("%s", (_name, state) => {
          it.each(notTheirs)(
            "changes no word and stays when %s",
            async (_who, session) => {
              keepWaiting();
              keepNew();
              openNew();
              const before = allWords();
              fetchAuthSession.mockResolvedValue(session);
              saveDraftToServer.mockResolvedValue({
                ok: true,
                revision: "two",
              });
              const { banner, press } = await openPage(state);

              expect(await press()).toBe("failed");
              expect(allWords()).toEqual(before);
              expectToStay(banner);
              expect(updateState).toHaveBeenCalledWith({
                serverDraftRevision: "two",
              });
            },
          );

          it.each(notTheirs)(
            "gives this account no words when none wait there and %s",
            async (_who, session) => {
              keepNew();
              const before = allWords();
              fetchAuthSession.mockResolvedValue(session);
              const { banner, press } = await openPage(state);

              expect(await press()).toBe("failed");
              expect(allWords()).toEqual(before);
              expectToStay(banner);
            },
          );

          it("leaves without a lookup of its own when it has no words", async () => {
            fetchAuthSession.mockResolvedValue(LOOKUP_FAILS);
            const { press } = await openPage(state);
            expect(await press()).toBe("left");
            expect(fetchAuthSession).not.toHaveBeenCalled();
          });

          it("leaves the waiting words alone when it has none and the lookup fails", async () => {
            keepWaiting();
            const before = allWords();
            fetchAuthSession.mockResolvedValue(LOOKUP_FAILS);
            const { press } = await openPage(state);
            expect(await press()).toBe("left");
            expect(allWords()).toEqual(before);
          });
        });

        it("replaces only the words on the same value and card when it goes on", async () => {
          keepWaiting();
          keepNew();
          const { press } = await openPage(savedBefore);
          expect(await press()).toBe("left");
          expect(allWords().sort()).toEqual([
            "u1: New card",
            "u1: New value",
            "u1: Waiting alone",
          ]);
        });

        it("replaces all of them when it is a new draft", async () => {
          keepWaiting();
          keepNew();
          const { press } = await openPage(draft);
          expect(await press()).toBe("left");
          expect(allWords().sort()).toEqual(["u1: New card", "u1: New value"]);
        });

        it("brings its words along when none wait", async () => {
          keepNew();
          openNew();
          const { press } = await openPage(savedBefore);
          expect(await press()).toBe("left");
          expect(allWords().sort()).toEqual([
            "u1: New open card",
            "u1: New value",
          ]);
        });

        describe("and is saved again after a failed lookup", () => {
          beforeEach(() => {
            keepWaiting();
            keepNew();
            fetchAuthSession.mockResolvedValueOnce(LOOKUP_FAILS);
            saveDraftToServer
              .mockResolvedValueOnce({ ok: true, revision: "two" })
              .mockResolvedValueOnce({ ok: true, revision: "three" });
          });

          it.each([
            ["a new draft", draft, ["u1: New card", "u1: New value"]],
            [
              "a draft saved before",
              savedBefore,
              ["u1: New card", "u1: New value", "u1: Waiting alone"],
            ],
          ])(
            "%s leaves, and nobody is asked about it",
            async (_name, state, expected) => {
              const { press } = await openPage(state);
              expect(await press()).toBe("failed");
              expect(await press()).toBe("left");
              expect(saveDraftToServer).toHaveBeenLastCalledWith(
                expect.objectContaining({ serverDraftRevision: "two" }),
                user.id,
              );
              expect(requestConfirm).not.toHaveBeenCalled();
              expect(allWords().sort()).toEqual(expected);
              expect(router.push).toHaveBeenCalledExactlyOnceWith("/profile");
            },
          );

          it("a draft laid over the account's one leaves too", async () => {
            const { markAccountDraftUnread } =
              await import("../../../app/(app)/create/utils/unreadAccountDraft");
            markAccountDraftUnread(user.id);
            loadServerDraft
              .mockResolvedValueOnce({ ok: true, draft: null })
              .mockResolvedValueOnce({
                ok: true,
                draft: { ...draft, serverDraftRevision: "two" },
              });
            const { press } = await openPage(draft);
            expect(await press()).toBe("failed");
            expect(await press()).toBe("left");
            expect(saveDraftToServer).toHaveBeenLastCalledWith(
              expect.objectContaining({ serverDraftRevision: "two" }),
              user.id,
            );
            expect(requestConfirm).not.toHaveBeenCalled();
            expect(allWords().sort()).toEqual([
              "u1: New card",
              "u1: New value",
            ]);
          });
        });
      });
    });

    describe("before the account's draft has been read", () => {
      const markUnread = async (userId: string) =>
        (
          await import("../../../app/(app)/create/utils/unreadAccountDraft")
        ).markAccountDraftUnread(userId);

      it("saves the answers on top of what the account holds", async () => {
        await markUnread(user.id);
        loadServerDraft.mockResolvedValue({
          ok: true,
          draft: { title: "Oak Court", communityLocation: "Leeds" },
        });
        saveDraftToServer.mockResolvedValue({ ok: true as const });
        await exitWith(draft);

        expect(saveDraftToServer).toHaveBeenCalledWith(
          {
            ...draft,
            communityLocation: "Leeds",
            currentStep: "community-structure",
          },
          user.id,
        );
        expect(clearState).toHaveBeenCalledTimes(1);
      });

      it("saves nothing, and stays, when the account's draft cannot be read", async () => {
        await markUnread(user.id);
        loadServerDraft.mockResolvedValue({ ok: false });
        const setBanner = await exitWith(draft);

        expect(setBanner).toHaveBeenLastCalledWith(saveFailed);
        expect(saveDraftToServer).not.toHaveBeenCalled();
        expect(clearState).not.toHaveBeenCalled();
        expect(router.push).not.toHaveBeenCalled();
      });

      describe("and it arrives after Exit was pressed", () => {
        const both: CreateFlowState = { ...draft, communityLocation: "Leeds" };

        /** The page, and what the draft's arrival does to it. */
        async function openPage() {
          await markUnread(user.id);
          loadServerDraft.mockResolvedValue({
            ok: true,
            draft: { title: "Oak Court", communityLocation: "Leeds" },
          });
          saveDraftToServer.mockResolvedValue({ ok: true as const });
          const { useCreateFlowExit } = await loadExitHook();
          const { clearAccountDraftUnread } =
            await import("../../../app/(app)/create/utils/unreadAccountDraft");
          const { result, rerender } = renderHook(
            ({ state }) =>
              useCreateFlowExit({
                checkBeforeSave: ruleIsUnchanged,
                state,
                currentStep: "community-structure",
                clearState,
                updateState,
                requestConfirm,
                router,
                user,
              }),
            { initialProps: { state: draft } },
          );
          return {
            exit: result.current,
            arrive: () => {
              rerender({ state: both });
              clearAccountDraftUnread();
            },
          };
        }

        const expectBothSavedOnce = () => {
          expect(saveDraftToServer).toHaveBeenCalledTimes(1);
          expect(saveDraftToServer).toHaveBeenCalledWith(
            {
              ...both,
              currentStep: "community-structure",
            },
            user.id,
          );
        };

        it("saves both when the question was open all along", async () => {
          const { exit, arrive } = await openPage();
          arrive();
          await act(() => exit());

          expectBothSavedOnce();
          expect(loadServerDraft).not.toHaveBeenCalled();
        });

        it("saves both when a logo is still on its way up", async () => {
          const { exit, arrive } = await openPage();
          pendingLogo.mockImplementationOnce(async (state) => {
            arrive();
            return { ok: true as const, state };
          });
          await act(() => exit());

          expectBothSavedOnce();
        });
      });

      it("lays the answers over the newer draft when the account's was saved in between", async () => {
        await markUnread(user.id);
        loadServerDraft
          .mockResolvedValueOnce({
            ok: true,
            draft: { communityLocation: "Leeds", serverDraftRevision: "one" },
          })
          .mockResolvedValueOnce({
            ok: true,
            draft: { communityLocation: "York", serverDraftRevision: "two" },
          });
        saveDraftToServer
          .mockResolvedValueOnce({
            ok: false,
            message: "",
            anotherDraft: "two",
          })
          .mockResolvedValueOnce({ ok: true, revision: "three" });
        const { useCreateFlowExit } = await loadExitHook();
        const { result } = renderHook(() =>
          useCreateFlowExit({
            checkBeforeSave: ruleIsUnchanged,
            state: draft,
            currentStep: "community-structure",
            clearState,
            updateState,
            requestConfirm,
            router,
            user,
          }),
        );
        await act(() => result.current());

        expect(requestConfirm).not.toHaveBeenCalled();
        expect(saveDraftToServer).toHaveBeenCalledTimes(2);
        expect(saveDraftToServer).toHaveBeenLastCalledWith(
          {
            ...draft,
            communityLocation: "York",
            serverDraftRevision: "two",
            currentStep: "community-structure",
          },
          user.id,
        );
        expect(router.push).toHaveBeenCalledWith("/profile");
      });

      describe("and the person writes on while it saves", () => {
        async function saveTwice(second: { ok: boolean }) {
          await markUnread(user.id);
          loadServerDraft.mockResolvedValue({
            ok: true,
            draft: { communityLocation: "Leeds" },
          });
          const { useCreateFlowExit } = await loadExitHook();
          const { result, rerender } = renderHook(
            ({ state }: { state: CreateFlowState }) =>
              useCreateFlowExit({
                checkBeforeSave: ruleIsUnchanged,
                state,
                currentStep: "community-structure",
                clearState,
                updateState,
                requestConfirm,
                router,
                user,
              }),
            { initialProps: { state: draft } },
          );
          saveDraftToServer
            .mockImplementationOnce(async () => {
              // The description is taken away again.
              rerender({ state: { title: "Maple Court Flats" } });
              return { ok: true, revision: "first" };
            })
            .mockResolvedValueOnce({ ...second, revision: "second" });
          // Inside act the new answers would reach the hook too late.
          await result.current();
        }

        it("saves the newest answers on top of what the account held before", async () => {
          await saveTwice({ ok: true });
          expect(loadServerDraft).toHaveBeenCalledTimes(1);
          expect(saveDraftToServer).toHaveBeenLastCalledWith(
            {
              title: "Maple Court Flats",
              communityLocation: "Leeds",
              currentStep: "community-structure",
              serverDraftRevision: "first",
            },
            user.id,
          );
          expect(clearState).toHaveBeenCalledTimes(1);
          expect(router.push).toHaveBeenCalledWith("/profile");
        });

        it("leaves the page's draft marked as older when the second save fails", async () => {
          await saveTwice({ ok: false });
          // The page lacks Leeds. With the save's mark it would replace it.
          expect(updateState).not.toHaveBeenCalled();
          expect(clearState).not.toHaveBeenCalled();
        });
      });

      it("asks the account for nothing when another person's was unread", async () => {
        await markUnread("u2");
        saveDraftToServer.mockResolvedValue({ ok: true as const });
        await exitWith(draft);

        expect(loadServerDraft).not.toHaveBeenCalled();
        expect(saveDraftToServer).toHaveBeenCalledTimes(1);
      });
    });

    it("sends no empty draft when Finish empties the page during the save", async () => {
      const { useCreateFlowExit } = await loadExitHook();
      const { result, rerender } = renderHook(
        ({ state }: { state: CreateFlowState }) =>
          useCreateFlowExit({
            checkBeforeSave: ruleIsUnchanged,
            state,
            currentStep: "community-name",
            clearState,
            updateState,
            requestConfirm,
            router,
            user,
          }),
        { initialProps: { state: draft } },
      );
      saveDraftToServer.mockImplementation(async () => {
        rerender({ state: {} });
        return { ok: true };
      });
      // Inside act the page's change would reach the hook too late.
      await result.current();
      expect(saveDraftToServer).toHaveBeenCalledTimes(1);
    });

    it("leaves the draft in the browser when account drafts are switched off", async () => {
      vi.stubEnv("NEXT_PUBLIC_ENABLE_BACKEND_SYNC", "false");
      await exitWith(draft);

      expect(saveDraftToServer).not.toHaveBeenCalled();
      expect(clearState).not.toHaveBeenCalled();
      expect(router.push).toHaveBeenCalledWith("/");
    });

    it("stays when account drafts are switched off and the browser did not take the answers", async () => {
      vi.stubEnv("NEXT_PUBLIC_ENABLE_BACKEND_SYNC", "false");
      const setDraftSaveBannerMessage = vi.fn();
      const { useCreateFlowExit } = await loadExitHook();
      const { result } = renderHook(() =>
        useCreateFlowExit({
          checkBeforeSave: ruleIsUnchanged,
          state: draft,
          currentStep: "community-name",
          clearState,
          updateState,
          requestConfirm,
          router,
          user,
          isDraftRefused: true,
          setDraftSaveBannerMessage,
        }),
      );
      await act(async () => {
        await result.current();
      });
      expect(setDraftSaveBannerMessage).toHaveBeenCalledExactlyOnceWith(
        messages.create.topNav.draftSaveNoRoomDescription,
      );
      expect(router.push).not.toHaveBeenCalled();
    });

    it("still saves changes to a finished Rule when account drafts are switched off", async () => {
      vi.stubEnv("NEXT_PUBLIC_ENABLE_BACKEND_SYNC", "false");
      updatePublishedRule.mockResolvedValue({ ok: true as const });
      await exitWith({
        ...draft,
        editingPublishedRuleId: "rule-1",
        cardsKeepingStoredWords: {},
      });

      expect(updatePublishedRule).toHaveBeenCalledTimes(1);
      expect(clearState).toHaveBeenCalledTimes(1);
    });

    it.each([503, 413, undefined])(
      "stays on the step with the draft and no server text when the save fails (%s)",
      async (status) => {
        saveDraftToServer.mockResolvedValue({
          ok: false as const,
          message: "DATABASE_URL is not configured",
          status,
        });
        const banner = await exitWith(draft);

        expect(banner).toHaveBeenCalledTimes(1);
        expect(banner).toHaveBeenCalledWith(saveFailed);
        expect(clearState).not.toHaveBeenCalled();
        expect(router.push).not.toHaveBeenCalled();
      },
    );

    it("shows no server text when saving a finished Rule fails", async () => {
      updatePublishedRule.mockResolvedValue({
        ok: false as const,
        error: "Service Unavailable",
        status: 503,
      });
      const banner = await exitWith({
        ...draft,
        editingPublishedRuleId: "rule-1",
        cardsKeepingStoredWords: {},
      });

      expect(banner).toHaveBeenCalledWith(saveFailed);
      expect(clearState).not.toHaveBeenCalled();
      expect(router.push).not.toHaveBeenCalled();
    });
  });

  describe("what the header is told", () => {
    const draft: CreateFlowState = { title: "Maple Court" };
    const edited: CreateFlowState = {
      ...draft,
      editingPublishedRuleId: "rule-1",
      cardsKeepingStoredWords: {},
    };

    async function outcomeOf(
      state: CreateFlowState,
      who: { id: string; email: string } | null,
    ) {
      const setDraftSaveBannerMessage = vi.fn();
      const { useCreateFlowExit } = await loadExitHook();
      const { result } = renderHook(() =>
        useCreateFlowExit({
          checkBeforeSave: ruleIsUnchanged,
          state,
          currentStep: "edit-rule",
          clearState,
          updateState,
          requestConfirm,
          router,
          user: who,
          setDraftSaveBannerMessage,
        }),
      );
      let outcome;
      await act(async () => {
        outcome = await result.current();
      });
      return { outcome, setDraftSaveBannerMessage };
    }

    it("a guest's draft has no account to go to", async () => {
      expect((await outcomeOf(draft, null)).outcome).toBe("refused");
      expect(saveDraftToServer).not.toHaveBeenCalled();
      expect(clearState).not.toHaveBeenCalled();
    });

    it.each([
      [null, 401, "refused"],
      [null, 403, "refused"],
      [null, 404, "refused"],
      [null, 500, "failed"],
      [null, undefined, "failed"],
      [user, 401, "loggedOut"],
      [user, 403, "failed"],
    ])(
      "a Rule that %o may not save (%s) is %s, and the answers stay",
      async (who, status, expected) => {
        updatePublishedRule.mockResolvedValue({
          ok: false,
          error: "x",
          status,
        });
        const { outcome, setDraftSaveBannerMessage } = await outcomeOf(
          edited,
          who,
        );
        expect(outcome).toBe(expected);
        const messagesShown = setDraftSaveBannerMessage.mock.calls.filter(
          ([message]) => message !== null,
        );
        expect(messagesShown).toHaveLength(expected === "failed" ? 1 : 0);
        expect(clearState).not.toHaveBeenCalled();
        expect(router.push).not.toHaveBeenCalled();
      },
    );

    it.each([
      ["the login ended", { status: 401 }],
      [
        "the save applies only to the account the page shows",
        { status: 409, isOtherAccount: true },
      ],
    ])("a draft stays, without a message: %s", async (_name, answer) => {
      saveDraftToServer.mockResolvedValue({
        ok: false,
        message: "x",
        ...answer,
      });
      const { outcome, setDraftSaveBannerMessage } = await outcomeOf(
        draft,
        user,
      );
      expect(outcome).toBe("loggedOut");
      expect(setDraftSaveBannerMessage).toHaveBeenCalledExactlyOnceWith(null);
      expect(clearState).not.toHaveBeenCalled();
    });

    it("a logo that finds the login ended keeps the draft here, unsaved", async () => {
      pendingLogo.mockResolvedValueOnce({ ok: false, reason: "logged_out" });
      expect((await outcomeOf(draft, user)).outcome).toBe("loggedOut");
      expect(saveDraftToServer).not.toHaveBeenCalled();
      expect(clearState).not.toHaveBeenCalled();
    });

    it("a draft that cannot be read because the login ended is not saved over", async () => {
      localStorage.setItem("create-flow-account-draft-unread", user.id);
      loadServerDraft.mockResolvedValue({ ok: false, loggedOut: true });
      expect((await outcomeOf(draft, user)).outcome).toBe("loggedOut");
      expect(saveDraftToServer).not.toHaveBeenCalled();
      expect(clearState).not.toHaveBeenCalled();
    });

    it("notes what the Rule says once it is saved and the page stays", async () => {
      updatePublishedRule.mockResolvedValue({ ok: true });
      const dialog = document.createElement("div");
      dialog.setAttribute("role", "dialog");
      dialog.setAttribute("aria-modal", "true");
      document.body.append(dialog);
      expect((await outcomeOf(edited, user)).outcome).toBe("writing");
      dialog.remove();
      expect(updateState).toHaveBeenCalledWith({
        editingRuleVersion: publishedRuleVersion({
          title: "T",
          summary: "S",
          document: {},
        }),
      });
    });

    it("a saved Rule keeps what this browser knows about it, and nothing of another Rule", async () => {
      updatePublishedRule.mockResolvedValue({ ok: true });
      const known = {
        finishedAt: "2026-01-01T00:00:00.000Z",
        agreement: { kind: "signed", changed: false },
        ownerEmail: "a@b.c",
        guestBanner: "closed",
      };
      readLastPublishedRule.mockReturnValue({ id: "rule-1", ...known });
      expect((await outcomeOf(edited, null)).outcome).toBe("left");
      expect(writeLastPublishedRule).toHaveBeenLastCalledWith(
        expect.objectContaining({ id: "rule-1", title: "T", ...known }),
      );

      readLastPublishedRule.mockReturnValue({ id: "rule-2", ...known });
      await outcomeOf(edited, null);
      expect(writeLastPublishedRule).toHaveBeenLastCalledWith({
        id: "rule-1",
        title: "T",
        summary: "S",
        document: {},
      });
    });
  });

  describe("people taken off the invitation list", () => {
    const state: CreateFlowState = {
      editingPublishedRuleId: "rule-1",
      cardsKeepingStoredWords: {},
      serverDraftRevision: "2026-12-20T10:00:00.000Z",
      stakeholderEmails: ["sam@example.org", "ana@example.org"],
      failedInviteEmails: ["ana@example.org"],
      inviteAttempt: {
        emails: ["rosa@example.org", "sam@example.org", "ana@example.org"],
        newRule: true,
        sent: ["rosa@example.org", "sam@example.org"],
      },
    };

    beforeEach(() => {
      updatePublishedRule.mockResolvedValue({ ok: true });
      deleteServerDraft.mockResolvedValue(true);
      deleteRuleStakeholder.mockResolvedValue({ ok: true });
      fetchRuleStakeholders.mockResolvedValue(
        ["rosa", "sam", "kim"].map((name) => ({
          id: `row-${name}`,
          email: `${name}@example.org`,
          status: "pending",
        })),
      );
    });

    async function exitWith(
      patch: Partial<CreateFlowState> = {},
      checkBeforeSave: Parameters<
        Awaited<ReturnType<typeof loadExitHook>>["useCreateFlowExit"]
      >[0]["checkBeforeSave"] = ruleIsUnchanged,
    ) {
      const setDraftSaveBannerMessage = vi.fn();
      const { useCreateFlowExit } = await loadExitHook();
      const { result } = renderHook(() =>
        useCreateFlowExit({
          checkBeforeSave,
          state: { ...state, ...patch },
          currentStep: "confirm-stakeholders",
          clearState,
          updateState,
          requestConfirm,
          router,
          user,
          setDraftSaveBannerMessage,
        }),
      );
      let outcome;
      await act(async () => {
        outcome = await result.current();
      });
      return { outcome, banner: setDraftSaveBannerMessage };
    }

    const expectToStay = () => {
      expect(clearState).not.toHaveBeenCalled();
      expect(router.push).not.toHaveBeenCalled();
      expect(deleteServerDraft).not.toHaveBeenCalled();
    };

    it("lose their access before the page is left, and nobody is invited", async () => {
      expect((await exitWith()).outcome).toBe("left");
      expect(deleteRuleStakeholder).toHaveBeenCalledExactlyOnceWith(
        "rule-1",
        "row-rosa",
      );
      expect(deleteRuleStakeholder.mock.invocationCallOrder[0]).toBeLessThan(
        clearState.mock.invocationCallOrder[0],
      );
      expect(addRuleStakeholder).not.toHaveBeenCalled();
      expect(router.push).toHaveBeenCalledOnce();
    });

    it("cost no request when there are none", async () => {
      const { outcome } = await exitWith({
        stakeholderEmails: state.inviteAttempt?.emails,
      });
      expect(outcome).toBe("left");
      expect(fetchRuleStakeholders).not.toHaveBeenCalled();
    });

    it.each([
      ["the list cannot be read", null, undefined, "failed"],
      ["the connection is lost", undefined, 0, "failed"],
      ["the server fails", undefined, 500, "failed"],
      ["the login ended", undefined, 401, "loggedOut"],
    ])("stay in the draft when %s", async (_what, rows, status, expected) => {
      if (rows === null) fetchRuleStakeholders.mockResolvedValue(null);
      deleteRuleStakeholder.mockResolvedValue({
        ok: false,
        error: "Database unavailable",
        status,
      });
      const { outcome, banner } = await exitWith();
      expect(outcome).toBe(expected);
      if (expected === "failed") {
        expect(banner).toHaveBeenLastCalledWith(
          messages.create.topNav.draftSaveBannerDescription,
        );
      }
      expectToStay();
      expect(updateState).toHaveBeenCalledExactlyOnceWith({
        editingRuleVersion: expect.any(String),
      });
    });

    it("keep their access when the Rule was not saved", async () => {
      updatePublishedRule.mockResolvedValue({
        ok: false,
        error: "x",
        status: 503,
      });
      expect((await exitWith()).outcome).toBe("failed");
      expect(fetchRuleStakeholders).not.toHaveBeenCalled();
      expectToStay();
    });

    it.each(["stopped", "loggedOut"] as const)(
      "keep their access when the check before the save says %s",
      async (outcome) => {
        await exitWith({}, async () => ({ outcome }));
        expect(updatePublishedRule).not.toHaveBeenCalled();
        expect(fetchRuleStakeholders).not.toHaveBeenCalled();
        expectToStay();
      },
    );
  });
});
