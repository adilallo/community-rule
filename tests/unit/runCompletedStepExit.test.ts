import { afterEach, beforeEach, describe, it, expect, vi } from "vitest";
import { CREATE_FLOW_ANONYMOUS_KEY } from "../../app/(app)/create/utils/anonymousDraftStorage";
import { runCompletedStepExit } from "../../app/(app)/create/utils/runCompletedStepExit";
import type { CreateFlowState } from "../../app/(app)/create/types";
import { buildPublishPayload } from "../../lib/create/buildPublishPayload";
import { createFlowStateForEditingPublishedRule } from "../../lib/create/beginEditingPublishedRule";
import {
  writeLastPublishedRule,
  type StoredLastPublishedRule,
} from "../../lib/create/lastPublishedRule";
import { keepWordsOf, ownersOfKeptWords } from "../utils/keptWords";

const shown: StoredLastPublishedRule = {
  id: "rule-1",
  title: "Oak Street Garden",
  summary: "We grow food together.",
  document: {
    methodSelections: {
      communication: [
        {
          id: "signal",
          label: "Signal",
          sections: { corePrinciple: "We write it down." },
        },
      ],
    },
  },
};

const readStagedFile = vi.hoisted(() => vi.fn());
vi.mock("../../lib/create/pendingCommunityAvatarUpload", async (original) => ({
  ...(await original<object>()),
  readPendingCommunityAvatarFile: readStagedFile,
}));

/** A draft as the wizard leaves it, and the Rule that Finish makes from it. */
const answers: CreateFlowState = {
  title: "Oak Street Garden",
  communityContext: "We grow food together.",
  selectedCommunicationMethodIds: ["signal"],
  communicationMethodDetailsById: {
    signal: {
      corePrinciple: "We write it down.",
      logisticsAdmin: "",
      codeOfConduct: "",
    },
  },
  selectedCommunitySizeIds: ["1"],
  stakeholderEmails: ["bo@example.org"],
  communityAvatarUrl: "/api/uploads/logo",
  communityAvatarFileName: "logo.png",
  currentStep: "final-review",
};
function finish(draft: CreateFlowState): StoredLastPublishedRule {
  const made = buildPublishPayload(draft);
  if (!made.ok) throw new Error("not a finished draft");
  return {
    id: "rule-1",
    title: made.title,
    summary: made.summary ?? null,
    document: made.document,
  };
}

const ownEdit = createFlowStateForEditingPublishedRule(shown);

async function exitWith(
  draft: object | null,
  rule: typeof shown | null = shown,
) {
  if (draft) {
    localStorage.setItem(CREATE_FLOW_ANONYMOUS_KEY, JSON.stringify(draft));
  }
  if (rule) writeLastPublishedRule(rule);
  const clearState = vi.fn();
  const clearAnonymousCreateFlowStorage = vi.fn();
  const router = { push: vi.fn() };
  await runCompletedStepExit({
    clearState,
    clearAnonymousCreateFlowStorage,
    router,
  });
  expect(router.push).toHaveBeenCalledWith("/");
  expect(clearAnonymousCreateFlowStorage).toHaveBeenCalledTimes(
    clearState.mock.calls.length,
  );
  return clearState.mock.calls.length === 1 ? "cleared" : "kept";
}

function emptyStorage() {
  readStagedFile.mockReset().mockResolvedValue(null);
  localStorage.clear();
  sessionStorage.clear();
}

describe("runCompletedStepExit", () => {
  beforeEach(emptyStorage);
  afterEach(emptyStorage);

  it.each([
    ["no draft", null],
    [
      "a page that was opened and left empty",
      { currentStep: "community-name" },
    ],
    ["the edit of this Rule", ownEdit],
    ["a changed edit of this Rule", { ...ownEdit, title: "Oak Street" }],
    [
      "this Rule's own answers",
      { ...ownEdit, editingPublishedRuleId: undefined },
    ],
  ])("clears %s", async (_name, draft) => {
    expect(await exitWith(draft)).toBe("cleared");
  });

  it.each([
    ["a new Rule", { title: "River Repair Club" }],
    [
      "a new Rule with the same name",
      { title: shown.title, communityContext: "Another one." },
    ],
    [
      "the edit of another Rule",
      { ...ownEdit, editingPublishedRuleId: "rule-2" },
    ],
  ])("keeps %s", async (_name, draft) => {
    expect(await exitWith(draft)).toBe("kept");
  });

  it.each([
    ["keeps the edit of another Rule that reads the same", "rule-2", "kept"],
    ["clears the same draft when it is no edit", undefined, "cleared"],
    ["takes an id of only spaces as no id", "  ", "cleared"],
  ])("%s", async (_name, editingPublishedRuleId, result) => {
    const draft = { ...answers, editingPublishedRuleId };
    expect(await exitWith(draft, finish(answers))).toBe(result);
  });

  it("keeps a draft when no finished Rule is known", async () => {
    expect(await exitWith({ title: "River Repair Club" }, null)).toBe("kept");
  });

  it.each<[string, CreateFlowState, CreateFlowState]>([
    ["with a logo", answers, answers],
    [
      "with a renamed logo file",
      answers,
      { ...answers, communityAvatarFileName: "garden.png" },
    ],
    [
      "whose logo never uploaded",
      { ...answers, communityAvatarUrl: undefined },
      { ...answers, communityAvatarUrl: undefined },
    ],
  ])("clears the draft just finished, %s", async (_name, made, draft) => {
    expect(await exitWith(draft, finish(made))).toBe("cleared");
  });

  it.each<[string, CreateFlowState]>([
    ["another logo", { communityAvatarUrl: "/api/uploads/other" }],
    ["no logo", { communityAvatarUrl: undefined }],
    ["another place", { communityLocation: "Boulder" }],
  ])("keeps a separate draft that differs by %s", async (_name, change) => {
    const draft = { ...answers, ...change };
    expect(await exitWith(draft, finish(answers))).toBe("kept");
  });

  it.each([
    ["is only in this browser", () => Promise.resolve(new File(["x"], "a"))],
    ["cannot be read", () => Promise.reject(new Error("blocked"))],
  ])("keeps a separate draft whose logo %s", async (_name, read) => {
    readStagedFile.mockImplementation(read);
    expect(await exitWith(answers, finish(answers))).toBe("kept");
  });

  it.each<[string, object | null, string[]]>([
    ["the edit of this Rule", ownEdit, ["draft", "rule-2"]],
    ["the draft that made it", answers, ["rule-1", "rule-2"]],
    ["no draft", null, ["draft", "rule-1", "rule-2"]],
    [
      "the edit of another Rule",
      { ...answers, editingPublishedRuleId: "rule-2" },
      ["draft", "rule-1", "rule-2"],
    ],
    [
      "another new Rule",
      { title: "River Repair Club" },
      ["draft", "rule-1", "rule-2"],
    ],
  ])(
    "beside %s only that draft's kept words go",
    async (_name, draft, left) => {
      keepWordsOf(undefined, "rule-1", "rule-2");
      await exitWith(draft, finish(answers));
      expect(ownersOfKeptWords()).toEqual(left);
    },
  );

  it("still leaves, and keeps the draft, when the logo is never read", async () => {
    vi.useFakeTimers();
    readStagedFile.mockReturnValue(new Promise(() => {}));
    const left = exitWith(answers, finish(answers));
    await vi.advanceTimersByTimeAsync(1_000);
    expect(await left).toBe("kept");
    vi.useRealTimers();
  });

  it("keeps a draft another tab writes while the logo is read", async () => {
    readStagedFile.mockImplementation(async () => {
      localStorage.setItem(
        CREATE_FLOW_ANONYMOUS_KEY,
        JSON.stringify({ title: "River Repair Club" }),
      );
      return null;
    });
    expect(await exitWith(answers, finish(answers))).toBe("kept");
  });
});
