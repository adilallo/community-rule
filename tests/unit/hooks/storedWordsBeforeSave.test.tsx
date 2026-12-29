import { act, renderHook } from "@testing-library/react";
import { useCallback, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useCreateFlowExit } from "../../../app/(app)/create/hooks/useCreateFlowExit";
import { useCreateFlowFinalize } from "../../../app/(app)/create/hooks/useCreateFlowFinalize";
import { useStoredWordsInEarlierDraft } from "../../../app/(app)/create/hooks/useStoredWordsInEarlierDraft";
import type { CheckRuleBeforeSave } from "../../../app/(app)/create/hooks/useReopenedRuleEdit";
import type { SettledCommunityLogo } from "../../../app/(app)/create/context/CommunityLogoUploadContext";
import type { CreateFlowState } from "../../../app/(app)/create/types";
import {
  commitMethodCard,
  openMethodCardWorkingCopy,
} from "../../../lib/create/methodCardWorkingCopy";
import { openRuleForEdit } from "../../../lib/create/openRuleForEdit";
import {
  createFlowStateFromPublishedRule,
  createFlowStateOpenedWithTodaysWords,
} from "../../../lib/create/publishedDocumentToCreateFlowState";
import { publishedRuleVersion } from "../../../lib/create/publishedRuleVersion";
import messages from "../../../messages/en/index";
import {
  MODIFIED,
  changingSteps,
  finishedRule,
  olderDecisionsRule,
  type FinishedRule,
} from "../../fixtures/olderFinishedRule";

const older = olderDecisionsRule(0);
const owner = { id: "u1", email: "owner@example.org" };
const RULE_URL = `/api/rules/${older.id}`;

type Answer = { status: number; body: unknown };
const found: Answer = {
  status: 200,
  body: { rule: older, viewerIsOwner: true },
};
const down: Answer = { status: 503, body: {} };
const notTheirs: Answer = {
  status: 404,
  body: { error: { code: "not_found", message: "" } },
};

/** What the page's own check answers. It shows the reason for `stopped`. */
const checkBeforeSave: CheckRuleBeforeSave = async ({ ruleId }) => {
  const read = await openRuleForEdit(ruleId);
  if (read.outcome === "open")
    return { outcome: "maySave", version: publishedRuleVersion(read.rule) };
  return { outcome: read.outcome === "loggedOut" ? "loggedOut" : "stopped" };
};

/** What the server gets when nothing is changed, or only `edit`. */
function sent(edit: (_state: CreateFlowState) => CreateFlowState = (s) => s) {
  const { title, summary, document } = finishedRule(
    edit(createFlowStateFromPublishedRule(older) as CreateFlowState),
  );
  return { title, summary, document };
}

/** A changed name, and one agreement in the group's own words. */
function edited(state: CreateFlowState): CreateFlowState {
  const copy = openMethodCardWorkingCopy(state, "decisionApproaches", MODIFIED);
  const patch = commitMethodCard(state, {
    ...copy,
    summary: "We try twice.",
  });
  return { ...state, ...patch, title: "Elm Street Pantry" };
}

describe("saving a dated Rule before its own words are back in the draft", () => {
  let reads: ((_answer: Answer | "offline") => void)[];
  /** Answers the later reads of the same press too. */
  let standing: Answer | "offline" | null;
  let saves: { method: string; url: string; body: unknown }[];
  let session: Answer;
  const router = { push: vi.fn() };
  const openLogin = vi.fn();
  const setDraftSaveBannerMessage = vi.fn();
  const requestConfirm = vi.fn();

  beforeEach(() => {
    reads = [];
    standing = null;
    saves = [];
    session = { status: 200, body: { user: owner } };
    localStorage.clear();
    // A new tab: it holds the draft, and no copy of the Rule.
    sessionStorage.clear();
    for (const mock of [router.push, openLogin, setDraftSaveBannerMessage])
      mock.mockReset();
    const response = ({ status, body }: Answer) =>
      new Response(JSON.stringify(body), { status });
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init: RequestInit = {}) => {
        const method = init.method ?? "GET";
        if (method !== "GET") {
          saves.push({ method, url, body: JSON.parse(String(init.body)) });
          return response({
            status: 200,
            body: { rule: { id: "rule-2", title: older.title } },
          });
        }
        if (url !== RULE_URL) return response(session);
        return new Promise<Response>((resolve, reject) => {
          const settle = (answer: Answer | "offline") =>
            answer === "offline"
              ? reject(new TypeError("Failed to fetch"))
              : resolve(response(answer));
          if (standing) settle(standing);
          else reads.push(settle);
        });
      }),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
    sessionStorage.clear();
  });

  /** The create flow's own three hooks around one draft. */
  function openPage(
    user: typeof owner | null = owner,
    settledLogo?: () => Promise<SettledCommunityLogo>,
  ) {
    return renderHook(() => {
      const [state, setState] = useState<CreateFlowState>(
        () => createFlowStateOpenedWithTodaysWords(older) as CreateFlowState,
      );
      const updateState = useCallback(
        (patch: Partial<CreateFlowState>) =>
          setState((previous) => ({ ...previous, ...patch })),
        [],
      );
      const clearState = useCallback(() => setState({}), []);
      useStoredWordsInEarlierDraft(state, updateState, "edit-rule");
      const exit = useCreateFlowExit({
        state,
        currentStep: "edit-rule",
        clearState,
        updateState,
        requestConfirm,
        router,
        user,
        checkBeforeSave,
        setDraftSaveBannerMessage,
      });
      const { finalize, publishBannerMessage } = useCreateFlowFinalize({
        state,
        router,
        openLogin,
        updateState,
        loginReturnPath: "/create/edit-rule",
        sessionUser: user,
        settledLogo,
        checkBeforeSave,
      });
      return { state, setState, exit, finalize, publishBannerMessage };
    }).result;
  }

  type Page = ReturnType<typeof openPage>;

  async function press(page: Page, name: "exit" | "finalize") {
    let done: Promise<unknown> = Promise.resolve();
    standing = null;
    await act(async () => {
      done = page.current[name]();
    });
    return () => act(async () => void (await done));
  }

  /** Answers the reads that wait and the ones this press still makes. */
  async function answerReads(answer: Answer | "offline") {
    standing = answer;
    await act(async () => {
      for (const read of reads.splice(0)) read(answer);
    });
  }

  const buttons = [
    [
      "Save and exit",
      "exit",
      () => setDraftSaveBannerMessage.mock.lastCall?.[0],
      messages.create.topNav.draftSaveBannerDescription,
    ],
    [
      "Finish",
      "finalize",
      (page: Page) => page.current.publishBannerMessage,
      messages.create.reviewAndComplete.publish.changesNotSaved,
    ],
  ] as const;

  describe.each(buttons)("%s", (_name, button, notice, notSaved) => {
    it("waits for a slow read, and saves the Rule's own words", async () => {
      const page = openPage();
      const finished = await press(page, button);
      expect(saves).toEqual([]);

      await answerReads(found);
      await finished();
      expect(saves).toEqual([{ method: "PATCH", url: RULE_URL, body: sent() }]);
      expect(changingSteps(saves[0].body as FinishedRule)).toBe(
        changingSteps(older),
      );
      expect(router.push).toHaveBeenCalledTimes(1);
    });

    it.each([
      ["the server is down", down],
      ["there is no connection", "offline"],
    ] as const)(
      "saves nothing when %s, and the next press works",
      async (_reason, failure) => {
        const page = openPage();
        await act(async () => page.current.setState(edited));
        const before = page.current.state;
        const failed = await press(page, button);
        await answerReads(failure);
        await failed();
        expect(saves).toEqual([]);
        expect(notice(page)).toBe(notSaved);
        expect(router.push).not.toHaveBeenCalled();
        expect(openLogin).not.toHaveBeenCalled();
        expect(page.current.state).toEqual(before);

        const finished = await press(page, button);
        expect(reads).toHaveLength(1);
        await answerReads(found);
        await finished();
        expect(saves).toEqual([
          { method: "PATCH", url: RULE_URL, body: sent(edited) },
        ]);
        expect(router.push).toHaveBeenCalledTimes(1);
      },
    );

    it("saves what was changed while the Rule was being read", async () => {
      const page = openPage();
      const finished = await press(page, button);
      await act(async () => page.current.setState(edited));
      await answerReads(found);
      await finished();
      expect(saves).toEqual([
        { method: "PATCH", url: RULE_URL, body: sent(edited) },
      ]);
      expect(router.push).toHaveBeenCalledTimes(1);
    });

    it("keeps what was changed while a read failed", async () => {
      const page = openPage();
      const finished = await press(page, button);
      await act(async () => page.current.setState(edited));
      await answerReads(down);
      await finished();
      expect(saves).toEqual([]);
      expect(page.current.state.title).toBe("Elm Street Pantry");
      expect(page.current.state.editingPublishedRuleId).toBe(older.id);
    });

    it("never changes a Rule that is somebody else's", async () => {
      const page = openPage();
      const finished = await press(page, button);
      await answerReads({
        status: 200,
        body: { rule: older, viewerIsOwner: false },
      });
      await finished();
      expect(saves).toEqual([]);
      expect(router.push).not.toHaveBeenCalled();
      expect(page.current.state.editingPublishedRuleId).toBe(older.id);
    });
  });

  it("finishes with the Rule's own words and a logo that was still being sent", async () => {
    const answers = { communityAvatarUrl: "/api/uploads/late" };
    let land = () => {};
    const page = openPage(
      owner,
      () =>
        new Promise((resolve) => {
          land = () => {
            page.current.setState((state) => ({ ...state, ...answers }));
            resolve({ ok: true, answers });
          };
        }),
    );
    const finished = await press(page, "finalize");
    await answerReads(found);
    expect(saves).toEqual([]);

    await act(async () => land());
    await finished();
    expect(saves).toEqual([
      {
        method: "PATCH",
        url: RULE_URL,
        body: sent((state) => ({ ...state, ...answers })),
      },
    ]);
    expect(JSON.stringify(saves[0].body)).toContain(answers.communityAvatarUrl);
    expect(page.current.publishBannerMessage).toBeNull();
    expect(router.push).toHaveBeenCalledTimes(1);
  });

  it("offers a guest who may not change the Rule another way to keep it", async () => {
    session = { status: 200, body: { user: null } };
    const page = openPage(null);
    let outcome: unknown;
    await act(async () => {
      const leaving = page.current.exit().then((result) => {
        outcome = result;
      });
      await Promise.resolve();
      standing = notTheirs;
      for (const read of reads.splice(0)) read(notTheirs);
      await leaving;
    });
    expect(outcome).toBe("refused");
    expect(saves).toEqual([]);

    const finished = await press(page, "finalize");
    await answerReads(notTheirs);
    await finished();
    expect(saves.map(({ method, url }) => [method, url])).toEqual([
      ["POST", "/api/rules"],
    ]);
  });

  it("asks an owner who was logged out to log in", async () => {
    session = { status: 200, body: { user: null } };
    const page = openPage();
    const finished = await press(page, "finalize");
    await answerReads(notTheirs);
    await finished();
    expect(openLogin).toHaveBeenCalledTimes(1);
    expect(saves).toEqual([]);
  });
});
