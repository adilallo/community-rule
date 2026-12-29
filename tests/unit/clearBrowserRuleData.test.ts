import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CREATE_FLOW_ANONYMOUS_KEY } from "../../app/(app)/create/utils/anonymousDraftStorage";
import { clearBrowserRuleData } from "../../app/(app)/create/utils/clearBrowserRuleData";
import { CORE_VALUE_DETAILS_STORAGE_KEY } from "../../app/(app)/create/utils/coreValueDetailsLocalStorage";
import { LAST_LOGIN_EMAIL_KEY } from "../../app/components/modals/Login/LoginForm";
import { CREATE_FLOW_LAST_PUBLISHED_KEY } from "../../lib/create/lastPublishedRule";
import { CREATE_FLOW_PENDING_KEEP_RULE_LOGIN_KEY } from "../../lib/create/pendingKeepRuleLogin";
import {
  keepWordsOf,
  keepWordsSavedFor,
  ownersOfKeptWords,
} from "../utils/keptWords";

const deleteServerDraft = vi.fn();

vi.mock("../../lib/create/api", () => ({
  deleteServerDraft: (...args: unknown[]) => deleteServerDraft(...args),
}));

describe("clearBrowserRuleData", () => {
  beforeEach(() => {
    deleteServerDraft.mockReset();
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  afterEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it("clears local draft keys and lastPublished without deleting the server draft", () => {
    window.localStorage.setItem(
      CREATE_FLOW_ANONYMOUS_KEY,
      JSON.stringify({ title: "Stale" }),
    );
    window.localStorage.setItem(
      CORE_VALUE_DETAILS_STORAGE_KEY,
      JSON.stringify({ v1: { meaning: "x" } }),
    );
    window.localStorage.setItem("create-flow-state", "{}");
    window.localStorage.setItem("create-flow-draft", "{}");
    window.sessionStorage.setItem(
      CREATE_FLOW_LAST_PUBLISHED_KEY,
      JSON.stringify({ id: "rule-1", title: "Garden", document: {} }),
    );
    window.sessionStorage.setItem(CREATE_FLOW_PENDING_KEEP_RULE_LOGIN_KEY, "1");

    clearBrowserRuleData();

    expect(window.localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY)).toBeNull();
    expect(window.localStorage.getItem(CORE_VALUE_DETAILS_STORAGE_KEY)).toBeNull();
    expect(window.localStorage.getItem("create-flow-state")).toBeNull();
    expect(window.localStorage.getItem("create-flow-draft")).toBeNull();
    expect(window.sessionStorage.getItem(CREATE_FLOW_LAST_PUBLISHED_KEY)).toBeNull();
    expect(
      window.sessionStorage.getItem(CREATE_FLOW_PENDING_KEEP_RULE_LOGIN_KEY),
    ).toBeNull();
    expect(deleteServerDraft).not.toHaveBeenCalled();
  });

  it("drops the words kept on cards, whoever's they are", () => {
    keepWordsOf("rule-1", undefined);
    keepWordsSavedFor("user-1");

    clearBrowserRuleData();

    expect(ownersOfKeptWords()).toEqual([]);
  });

  it("forgets the address typed at Log in, so the next person here does not see it", () => {
    window.sessionStorage.setItem(LAST_LOGIN_EMAIL_KEY, "dani@example.com");

    clearBrowserRuleData();

    expect(window.sessionStorage.getItem(LAST_LOGIN_EMAIL_KEY)).toBeNull();
  });
});
