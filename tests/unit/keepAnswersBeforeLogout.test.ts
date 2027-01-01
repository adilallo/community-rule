import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  CREATE_FLOW_ANONYMOUS_REV_KEY,
  readAnonymousCreateFlowStateUntracked,
  resetAnonymousDraftWriteTracking,
  writeAnonymousCreateFlowState,
} from "../../app/(app)/create/utils/anonymousDraftStorage";
import {
  keepAnswersBeforeLogout,
  readAnswersHere,
} from "../../app/(app)/create/utils/keepAnswersBeforeLogout";
import { saveCardWordsFor } from "../../app/(app)/create/utils/openCardStorage";
import { openDraftCopy } from "../../app/(app)/create/utils/openDraftCopy";
import {
  DRAFT_KEY,
  ownCopy,
  rememberLastAccount,
  resetDraftAccount,
} from "../../lib/create/draftAccount";
import { createFlowStateForEditingPublishedRule } from "../../lib/create/beginEditingPublishedRule";
import { writeLastPublishedRule } from "../../lib/create/lastPublishedRule";
import draftQuestion from "../../messages/en/components/draftQuestion.json";
import { keepWordsOf } from "../utils/keptWords";

const ana = { id: "account-ana", email: "ana@example.org" };
const REVISION = "2026-12-02T10:00:00.000Z";
const RULE = {
  id: "rule-1",
  title: "Oak Street Garden",
  summary: null,
  document: { sections: [] },
};

let save: () => Response;
let readRule: () => Response;
const ask = vi.fn<(_options: object) => Promise<boolean>>();
const answer = (body: object, status = 200) =>
  new Response(JSON.stringify(body), { status });
const opened = createFlowStateForEditingPublishedRule(RULE);
/** What a browser without its own copy of the Rule hears when it asks. */
const ruleAnswers = {
  deleted: () => answer({ error: { code: "not_found" } }, 404),
  unread: () => answer({}, 500),
};
const saves = () =>
  vi.mocked(fetch).mock.calls.filter(([, init]) => init?.method === "PUT");

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  resetDraftAccount();
  resetAnonymousDraftWriteTracking();
  rememberLastAccount(ana);
  openDraftCopy(ana.id, "profile");
  save = () => answer({ draft: { updatedAt: REVISION } });
  readRule = () => answer({}, 404);
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string, init?: RequestInit) => {
      if (init?.method === "PUT") return save();
      if (input === "/api/auth/session") return answer({ user: ana });
      return input === `/api/rules/${RULE.id}` ? readRule() : answer({}, 404);
    }),
  );
  ask.mockReset().mockResolvedValue(false);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  resetDraftAccount();
  resetAnonymousDraftWriteTracking();
});

describe("keepAnswersBeforeLogout", () => {
  it("neither saves nor asks when the browser holds nothing", async () => {
    expect(await keepAnswersBeforeLogout(ana.id, ask)).toBe(true);
    expect(saves()).toEqual([]);
    expect(ask).not.toHaveBeenCalled();
  });

  it("names the save in the draft, so a later save is not refused", async () => {
    writeAnonymousCreateFlowState({ title: "River Choir" });
    expect(await keepAnswersBeforeLogout(ana.id, ask)).toBe(true);
    expect(ask).not.toHaveBeenCalled();
    expect(readAnonymousCreateFlowStateUntracked()).toMatchObject({
      title: "River Choir",
      serverDraftRevision: REVISION,
    });
  });

  it("asks with the button that keeps the answers first", async () => {
    save = () => answer({}, 500);
    writeAnonymousCreateFlowState({ title: "River Choir" });
    expect(await keepAnswersBeforeLogout(ana.id, ask)).toBe(false);
    const { title, description, keep, proceed } = draftQuestion.logOut;
    expect(ask).toHaveBeenCalledWith({
      title,
      description,
      cancelText: keep,
      proceedText: proceed,
      keepFirst: true,
    });
  });

  it("asks when the site does not save drafts to accounts", async () => {
    vi.stubEnv("NEXT_PUBLIC_ENABLE_BACKEND_SYNC", "false");
    writeAnonymousCreateFlowState({ title: "River Choir" });
    expect(await keepAnswersBeforeLogout(ana.id, ask)).toBe(false);
    expect(saves()).toEqual([]);
  });

  it.each([
    { where: "the draft in this browser", keep: () => keepWordsOf(undefined) },
    {
      where: "the saved draft",
      keep: () => {
        keepWordsOf(undefined);
        saveCardWordsFor(ana.id);
      },
    },
  ])("asks when a card of $where has unsaved words", async ({ keep }) => {
    writeAnonymousCreateFlowState({ title: "River Choir" });
    keep();
    expect(await keepAnswersBeforeLogout(ana.id, ask)).toBe(false);
    expect(ask).toHaveBeenCalledTimes(1);
  });

  it.each([
    { rule: "was deleted", read: ruleAnswers.deleted },
    { rule: "cannot be read", read: ruleAnswers.unread },
  ])(
    "saves changes to a finished Rule that $rule, and asks when it cannot",
    async ({ read }) => {
      readRule = read;
      const changed = { ...opened, title: "Oak Street Orchard" };
      writeAnonymousCreateFlowState(changed);
      save = () => answer({}, 500);
      expect(await keepAnswersBeforeLogout(ana.id, ask)).toBe(false);
      expect(ask).toHaveBeenCalledTimes(1);
      expect(readAnonymousCreateFlowStateUntracked()).toMatchObject(changed);

      save = () => answer({ draft: { updatedAt: REVISION } });
      expect(await keepAnswersBeforeLogout(ana.id, ask)).toBe(true);
      expect(ask).toHaveBeenCalledTimes(1);
      const sent = JSON.parse(String(saves().at(-1)?.[1]?.body)).payload;
      expect(sent).toMatchObject({
        title: "Oak Street Orchard",
        editingPublishedRuleId: RULE.id,
      });
    },
  );

  it("starts again with answers another tab wrote while it asked", async () => {
    save = () => answer({}, 500);
    writeAnonymousCreateFlowState({ title: "River Choir" });
    ask.mockImplementation(async () => {
      if (ask.mock.calls.length === 1) {
        const copy = ownCopy(ana.id);
        localStorage.setItem(
          DRAFT_KEY + copy,
          '{"title":"River Choir and Band"}',
        );
        localStorage.setItem(
          CREATE_FLOW_ANONYMOUS_REV_KEY + copy,
          String(Date.now() + 1000),
        );
        save = () => answer({ draft: { updatedAt: REVISION } });
      }
      return true;
    });
    expect(await keepAnswersBeforeLogout(ana.id, ask)).toBe(true);
    expect(ask).toHaveBeenCalledTimes(1);
    expect(String(saves().at(-1)?.[1]?.body)).toContain("River Choir and Band");
  });
});

describe("readAnswersHere", () => {
  it("does not count a finished Rule that was only opened", async () => {
    writeLastPublishedRule(RULE);
    writeAnonymousCreateFlowState(opened);
    expect(await readAnswersHere()).toBeNull();
    writeAnonymousCreateFlowState({ ...opened, title: "Oak Street Orchard" });
    expect(await readAnswersHere()).toMatchObject({
      title: "Oak Street Orchard",
    });
  });

  it.each([
    { rule: "was deleted", read: ruleAnswers.deleted },
    { rule: "cannot be read", read: ruleAnswers.unread },
  ])("counts a finished Rule that $rule", async ({ read }) => {
    readRule = read;
    writeAnonymousCreateFlowState({ ...opened, title: "Oak Street Orchard" });
    expect(await readAnswersHere()).toMatchObject({
      title: "Oak Street Orchard",
    });
  });

  it("counts people who were not invited yet", async () => {
    writeLastPublishedRule(RULE);
    writeAnonymousCreateFlowState({
      ...opened,
      inviteMessage: "Please read this by Sunday.",
    });
    expect(await readAnswersHere()).not.toBeNull();
  });
});
