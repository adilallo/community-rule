import { beforeEach, describe, expect, it } from "vitest";
import { clearBrowserCopyOfDraft } from "../../app/(app)/create/utils/clearCreateFlowPersistedDrafts";
import { CREATE_FLOW_ANONYMOUS_KEY } from "../../app/(app)/create/utils/anonymousDraftStorage";
import { hasBrowserCreateFlowDraft } from "../../app/(app)/create/utils/createRuleEntry";
import { CORE_VALUE_DETAILS_STORAGE_KEY } from "../../app/(app)/create/utils/coreValueDetailsLocalStorage";
import type { CreateFlowState } from "../../app/(app)/create/types";
import { keepWordsOf, ownersOfKeptWords } from "../utils/keptWords";

const saved: CreateFlowState = {
  title: "Fern Street Garden",
  serverDraftRevision: "2026-12-01T00:00:00.000Z",
};

describe("clearBrowserCopyOfDraft", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it.each<[string, CreateFlowState]>([
    ["the same answers", { title: "Fern Street Garden" }],
    ["newer answers on that save", { ...saved, title: "Fern Street" }],
    ["a page nobody answered", { currentStep: "community-name" }],
  ])("clears %s", (_name, local) => {
    localStorage.setItem(CREATE_FLOW_ANONYMOUS_KEY, JSON.stringify(local));
    localStorage.setItem(
      CORE_VALUE_DETAILS_STORAGE_KEY,
      JSON.stringify({ care: { meaning: "We show up.", signals: "" } }),
    );
    clearBrowserCopyOfDraft(saved);
    expect(localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY)).toBeNull();
    expect(hasBrowserCreateFlowDraft()).toBe(false);
  });

  it("keeps another draft, which nobody asked to delete", () => {
    localStorage.setItem(
      CREATE_FLOW_ANONYMOUS_KEY,
      JSON.stringify({ title: "Oak Court" }),
    );
    clearBrowserCopyOfDraft(saved);
    expect(hasBrowserCreateFlowDraft()).toBe(true);
  });

  it.each<[string, CreateFlowState, CreateFlowState, string[]]>([
    ["a new Rule's draft", saved, saved, ["r1", "r2"]],
    [
      "changes to a finished Rule",
      { ...saved, editingPublishedRuleId: "r1" },
      { ...saved, editingPublishedRuleId: "r1" },
      ["r2", "draft"],
    ],
    ["another draft", { title: "Oak Court" }, saved, ["r1", "r2", "draft"]],
  ])(
    "with %s here, only the words of what it clears go",
    (_what, local, deleted, stay) => {
      localStorage.setItem(CREATE_FLOW_ANONYMOUS_KEY, JSON.stringify(local));
      keepWordsOf("r1", "r2", undefined);
      clearBrowserCopyOfDraft(deleted);
      expect(ownersOfKeptWords()).toEqual(stay);
    },
  );
});
