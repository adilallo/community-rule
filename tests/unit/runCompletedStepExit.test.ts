import { afterEach, beforeEach, describe, it, expect, vi } from "vitest";
import { CREATE_FLOW_ANONYMOUS_KEY } from "../../app/(app)/create/utils/anonymousDraftStorage";
import { runCompletedStepExit } from "../../app/(app)/create/utils/runCompletedStepExit";
import { createFlowStateForEditingPublishedRule } from "../../lib/create/beginEditingPublishedRule";
import {
  writeLastPublishedRule,
  type StoredLastPublishedRule,
} from "../../lib/create/lastPublishedRule";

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
const ownEdit = createFlowStateForEditingPublishedRule(shown);

function exitWith(draft: object | null, rule: typeof shown | null = shown) {
  if (draft) {
    localStorage.setItem(CREATE_FLOW_ANONYMOUS_KEY, JSON.stringify(draft));
  }
  if (rule) writeLastPublishedRule(rule);
  const clearState = vi.fn();
  const clearAnonymousCreateFlowStorage = vi.fn();
  const router = { push: vi.fn() };
  runCompletedStepExit({ clearState, clearAnonymousCreateFlowStorage, router });
  expect(router.push).toHaveBeenCalledWith("/");
  expect(clearAnonymousCreateFlowStorage).toHaveBeenCalledTimes(
    clearState.mock.calls.length,
  );
  return clearState.mock.calls.length === 1 ? "cleared" : "kept";
}

function emptyStorage() {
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
  ])("clears %s", (_name, draft) => {
    expect(exitWith(draft)).toBe("cleared");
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
  ])("keeps %s", (_name, draft) => {
    expect(exitWith(draft)).toBe("kept");
  });

  it("keeps a draft when no finished Rule is known", () => {
    expect(exitWith({ title: "River Repair Club" }, null)).toBe("kept");
  });
});
