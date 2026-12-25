import { afterEach, describe, expect, it, vi } from "vitest";
import { clearAnonymousCreateFlowStorage } from "../../app/(app)/create/utils/anonymousDraftStorage";
import {
  forgetKeptCopy,
  keepCopy,
  readKeptCopies,
} from "../../app/(app)/create/utils/openCardStorage";
import type { MethodCardWorkingCopy } from "../../lib/create/methodCardWorkingCopy";

const copyOf = (cardId: string, summary = ""): MethodCardWorkingCopy => ({
  group: "communication",
  cardId,
  name: cardId,
  summary,
  details: { corePrinciple: "", logisticsAdmin: "", codeOfConduct: "" },
  addedParts: [],
  visitedPartIds: [],
});

const kept = (ruleId?: string) =>
  readKeptCopies(ruleId, "communication").map((copy) => [
    copy.cardId,
    copy.summary,
  ]);

afterEach(() => {
  vi.restoreAllMocks();
  clearAnonymousCreateFlowStorage();
});

describe("kept card words", () => {
  it("holds one copy of each card, the last one kept first", () => {
    keepCopy(undefined, copyOf("signal", "first"));
    keepCopy(undefined, copyOf("slack"));
    keepCopy(undefined, copyOf("signal", "second"));
    expect(kept()).toEqual([
      ["signal", "second"],
      ["slack", ""],
    ]);
    expect(readKeptCopies(undefined, "membership")).toEqual([]);
  });

  it("keeps the words of a finished Rule apart from a new one", () => {
    keepCopy("rule-1", copyOf("signal", "in the finished Rule"));
    keepCopy(undefined, copyOf("signal", "in the draft"));
    forgetKeptCopy(undefined, copyOf("signal"));
    expect(kept()).toEqual([]);
    expect(kept("rule-1")).toEqual([["signal", "in the finished Rule"]]);
  });

  it("goes with the draft", () => {
    keepCopy(undefined, copyOf("signal"));
    clearAnonymousCreateFlowStorage();
    expect(kept()).toEqual([]);
  });

  it("stays when the draft moves to the account", () => {
    keepCopy(undefined, copyOf("signal", "words"));
    clearAnonymousCreateFlowStorage({ preserveCardWords: true });
    expect(kept()).toEqual([["signal", "words"]]);
  });

  it("holds on this page when the browser stores nothing", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("full");
    });
    keepCopy(undefined, copyOf("signal", "words"));
    expect(kept()).toEqual([["signal", "words"]]);
  });

  it("reads nothing from words it can't use", () => {
    window.localStorage.setItem(
      "create-flow-kept-cards",
      JSON.stringify([null, { copy: { cardId: "signal" } }]),
    );
    expect(kept()).toEqual([]);
  });
});
