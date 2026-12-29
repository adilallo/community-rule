import { afterEach, describe, expect, it, vi } from "vitest";
import { clearAnonymousCreateFlowStorage } from "../../app/(app)/create/utils/anonymousDraftStorage";
import {
  clearCardWordsOf,
  forgetKeptCopy,
  forgetKeptValue,
  hasCardWordsOf,
  keepCopy,
  keepValue,
  readCardWords,
  readKeptCopies,
  readKeptValue,
  readOpenCard,
  writeOpenCard,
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

const words = (meaning: string) => ({
  details: { meaning, signals: "" },
  blocks: null,
});

const openOn = (ruleId?: string) => {
  const copy = copyOf("signal", "open");
  writeOpenCard({ place: "review", ruleId, opened: copy, copy });
};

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

describe("kept words of a value", () => {
  it("holds the last words of each value, apart for each Rule", () => {
    keepValue(undefined, "trust", words("first"));
    keepValue(undefined, "care", words("other"));
    keepValue("rule-1", "trust", words("in the finished Rule"));
    keepValue(undefined, "trust", words("second"));
    expect(readKeptValue(undefined, "trust")).toEqual(words("second"));

    forgetKeptValue(undefined, "trust");
    expect(readKeptValue(undefined, "trust")).toBeUndefined();
    expect(readKeptValue(undefined, "care")).toEqual(words("other"));
    expect(readKeptValue("rule-1", "trust")).toEqual(
      words("in the finished Rule"),
    );
  });

  it("holds a changed name", () => {
    keepValue(undefined, "trust", { ...words("first"), label: "Good faith" });
    expect(readKeptValue(undefined, "trust")?.label).toBe("Good faith");
  });

  it("counts as words of the draft, and goes with it", () => {
    expect(readCardWords()).toBe("");
    keepValue(undefined, "trust", words("first"));
    expect(readCardWords()).toContain("first");
    clearAnonymousCreateFlowStorage({ preserveCardWords: true });
    expect(readKeptValue(undefined, "trust")).toEqual(words("first"));
    clearAnonymousCreateFlowStorage();
    expect(readKeptValue(undefined, "trust")).toBeUndefined();
  });

  it("holds on this page when the browser stores nothing", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("full");
    });
    keepValue(undefined, "trust", words("first"));
    expect(readKeptValue(undefined, "trust")).toEqual(words("first"));
  });

  it("reads nothing from words it can't use", () => {
    window.localStorage.setItem(
      "create-flow-kept-values",
      JSON.stringify([null, { id: "trust" }, { id: "trust", words: {} }]),
    );
    expect(readKeptValue(undefined, "trust")).toBeUndefined();
  });
});

describe("the words of one finished Rule", () => {
  const others = [
    ["another finished Rule", "rule-2"],
    ["the saved draft, without an id", undefined],
  ] as const;

  it("counts a kept card, a kept value and the open card of this Rule", () => {
    expect(hasCardWordsOf("rule-1")).toBe(false);
    keepCopy("rule-1", copyOf("signal"));
    expect(hasCardWordsOf("rule-1")).toBe(true);
    clearCardWordsOf("rule-1");
    expect(hasCardWordsOf("rule-1")).toBe(false);
    keepValue("rule-1", "trust", words("first"));
    expect(hasCardWordsOf("rule-1")).toBe(true);
    clearCardWordsOf("rule-1");
    expect(hasCardWordsOf("rule-1")).toBe(false);
    openOn("rule-1");
    expect(hasCardWordsOf("rule-1")).toBe(true);
    clearCardWordsOf("rule-1");
    expect(hasCardWordsOf("rule-1")).toBe(false);
    expect(readCardWords()).toBe("");
  });

  it.each(others)("does not count or clear those of %s", (_name, ruleId) => {
    keepCopy(ruleId, copyOf("signal", "words"));
    keepValue(ruleId, "trust", words("first"));
    openOn(ruleId);
    expect(hasCardWordsOf("rule-1")).toBe(false);
    keepCopy("rule-1", copyOf("signal", "in the finished Rule"));
    keepValue("rule-1", "trust", words("in the finished Rule"));

    clearCardWordsOf("rule-1");
    expect(kept("rule-1")).toEqual([]);
    expect(readKeptValue("rule-1", "trust")).toBeUndefined();
    expect(kept(ruleId)).toEqual([["signal", "words"]]);
    expect(readKeptValue(ruleId, "trust")).toEqual(words("first"));
    expect(readOpenCard("review", ruleId)?.copy.summary).toBe("open");
  });

  it("tells them apart when the browser stores nothing", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("full");
    });
    for (const ruleId of ["rule-1", "rule-2", undefined]) {
      keepCopy(ruleId, copyOf("signal", "words"));
      keepValue(ruleId, "trust", words("first"));
    }
    expect(hasCardWordsOf("rule-1")).toBe(true);
    clearCardWordsOf("rule-1");
    expect(hasCardWordsOf("rule-1")).toBe(false);
    for (const ruleId of ["rule-2", undefined]) {
      expect(kept(ruleId)).toEqual([["signal", "words"]]);
      expect(readKeptValue(ruleId, "trust")).toEqual(words("first"));
    }
  });

  it("leaves an open card it can't read", () => {
    window.sessionStorage.setItem("create-flow-open-card", "{");
    expect(hasCardWordsOf("rule-1")).toBe(false);
    clearCardWordsOf("rule-1");
    expect(window.sessionStorage.getItem("create-flow-open-card")).toBe("{");
  });
});
