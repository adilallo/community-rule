import { afterEach, describe, expect, it, vi } from "vitest";
import { clearAnonymousCreateFlowStorage } from "../../app/(app)/create/utils/anonymousDraftStorage";
import {
  clearCardWords,
  clearCardWordsOf,
  clearCardWordsSavedFor,
  forgetKeptCopy,
  forgetKeptValue,
  hasCardWordsOf,
  hasCardWordsSavedFor,
  keepCopy,
  keepValue,
  readCardWordsOf,
  readKeptCopies,
  readKeptValue,
  readKeptValueNames,
  readOpenCard,
  readOpenValue,
  saveCardWordsFor,
  takeBackCardWordsSavedFor,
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

const named = (meaning: string) => ({ ...words(meaning), label: "Trust" });
const openValueOn = (ruleId?: string, customized?: string) => {
  const value = {
    id: "trust",
    opened: named(""),
    words: named("open"),
    customized: customized ? named(customized) : null,
  };
  return writeOpenCard({ place: "review", ruleId, value });
};

afterEach(() => {
  vi.restoreAllMocks();
  clearCardWords();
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

  it("stays when the browser's draft is emptied", () => {
    keepCopy(undefined, copyOf("signal", "words"));
    clearAnonymousCreateFlowStorage();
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

  it("counts as words of its own Rule or draft only", () => {
    expect(readCardWordsOf([undefined, "rule-1"])).toBe("");
    keepValue(undefined, "trust", words("first"));
    expect(readCardWordsOf(["rule-1"])).toBe("");
    expect(readCardWordsOf(["rule-1", undefined])).toContain("first");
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
    expect(readCardWordsOf(["rule-1"])).toBe("");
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

describe("an open card of another draft", () => {
  it.each([
    ["a finished Rule", "rule-1", undefined],
    ["the draft", undefined, "rule-1"],
  ])("of %s is kept when a card opens elsewhere", (_name, before, now) => {
    openOn(before);
    openOn(now);
    expect(kept(before)).toEqual([["signal", "open"]]);
    expect(readOpenCard("review", now)?.copy.summary).toBe("open");
  });

  it("is written over by a card of the same draft", () => {
    openOn("rule-1");
    openOn("rule-1");
    expect(kept("rule-1")).toEqual([]);
  });

  it("is kept when another card, value or screen of the same draft follows", () => {
    openOn("rule-1");
    openValueOn("rule-1");
    expect(kept("rule-1")).toEqual([["signal", "open"]]);

    const copy = copyOf("slack", "first");
    writeOpenCard({ place: "review", ruleId: "rule-1", opened: copy, copy });
    expect(readKeptValue("rule-1", "trust")).toEqual(named("open"));
    writeOpenCard({
      place: "communication",
      ruleId: "rule-1",
      opened: copy,
      copy: copyOf("slack", "second"),
    });
    expect(kept("rule-1")).toContainEqual(["slack", "first"]);
  });
});

describe("an open value", () => {
  it("is read only on its own screen and for its own Rule", () => {
    expect(openValueOn()).toBe(true);
    expect(readOpenValue("review", undefined)?.words).toEqual(named("open"));
    expect(readOpenValue("core-values", undefined)).toBeNull();
    expect(readOpenValue("review", "rule-1")).toBeNull();
    expect(readOpenCard("review", undefined)).toBeNull();

    openOn();
    expect(readOpenValue("review", undefined)).toBeNull();
  });

  it("is kept when a card of another draft opens, with what was typed last", () => {
    openValueOn("rule-1");
    openOn();
    expect(readKeptValue("rule-1", "trust")).toEqual(named("open"));

    openValueOn(undefined, "in Customize");
    openOn("rule-1");
    expect(readKeptValue(undefined, "trust")).toEqual(named("in Customize"));
    expect(readKeptValueNames(undefined)).toEqual([
      { id: "trust", label: "Trust" },
    ]);
  });

  it("goes with its own draft only", () => {
    openValueOn();
    clearCardWordsOf("rule-1");
    expect(hasCardWordsOf(undefined)).toBe(true);
    clearCardWordsOf(undefined);
    expect(hasCardWordsOf(undefined)).toBe(false);
  });

  it("waits for a saved draft, and is free once that draft is loaded", () => {
    openValueOn();
    saveCardWordsFor("maya");
    expect(readOpenValue("review", undefined)).toBeNull();
    expect(readKeptValue(undefined, "trust")).toBeUndefined();
    takeBackCardWordsSavedFor("maya");
    expect(readKeptValue(undefined, "trust")).toEqual(named("open"));
  });

  it("says when the browser refuses to store it", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("full");
    });
    expect(openValueOn()).toBe(false);
  });

  it.each([
    [{ id: "trust", opened: named(""), words: words("x"), customized: null }],
    [{ id: 1, opened: named(""), words: named(""), customized: null }],
    [{ id: "trust", opened: named(""), words: named("") }],
    [null],
  ])("is left alone when it can't be read: %j", (value) => {
    window.sessionStorage.setItem(
      "create-flow-open-card",
      JSON.stringify({ place: "review", value }),
    );
    expect(readOpenValue("review", undefined)).toBeNull();
  });
});

describe("words that wait for a draft on an account", () => {
  const save = (userId: string, summary = "saved") => {
    keepCopy(undefined, copyOf("signal", summary));
    keepValue(undefined, "trust", words(summary));
    saveCardWordsFor(userId);
  };
  const expectFree = (summary: string | undefined) => {
    expect(kept()).toEqual(summary ? [["signal", summary]] : []);
    expect(readKeptValue(undefined, "trust")?.details.meaning).toBe(summary);
  };

  it("show nowhere until that draft is loaded, and are free then", () => {
    save("maya");
    expectFree(undefined);
    expect(readCardWordsOf([undefined])).toBe("");
    expect(hasCardWordsSavedFor("maya")).toBe(true);

    takeBackCardWordsSavedFor("maya");
    expectFree("saved");
    expect(hasCardWordsSavedFor("maya")).toBe(false);
  });

  it("are neither shown to the next person here nor deleted by them", () => {
    save("maya");
    takeBackCardWordsSavedFor("bo");
    expectFree(undefined);

    save("bo", "of the next person");
    clearCardWordsSavedFor("bo");
    clearCardWordsOf(undefined);
    expect(hasCardWordsSavedFor("bo")).toBe(false);
    takeBackCardWordsSavedFor("maya");
    expectFree("saved");
  });

  it("stay beside a new draft's words on the same card", () => {
    save("maya");
    keepCopy(undefined, copyOf("signal", "new"));
    keepValue(undefined, "trust", words("new"));
    expectFree("new");
    forgetKeptCopy(undefined, copyOf("signal"));
    forgetKeptValue(undefined, "trust");
    takeBackCardWordsSavedFor("maya");
    expectFree("saved");
  });

  it("give way to newer words of the same draft", () => {
    save("maya", "older");
    save("maya", "newer");
    keepCopy(undefined, copyOf("signal", "newest"));
    keepValue(undefined, "trust", words("newest"));
    takeBackCardWordsSavedFor("maya");
    expectFree("newest");
    clearCardWordsOf(undefined);
    expect(readCardWordsOf([undefined])).toBe("");
  });

  it("take the open card along, and leave a finished Rule's alone", () => {
    keepCopy("rule-1", copyOf("signal", "in the finished Rule"));
    openOn();
    saveCardWordsFor("maya");
    expect(readOpenCard("review", undefined)).toBeNull();
    takeBackCardWordsSavedFor("maya");
    clearCardWordsSavedFor("maya");
    expect(kept()).toEqual([["signal", "open"]]);
    expect(kept("rule-1")).toEqual([["signal", "in the finished Rule"]]);
  });

  it("work the same when the browser stores nothing", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("full");
    });
    save("maya");
    expectFree(undefined);
    takeBackCardWordsSavedFor("maya");
    expectFree("saved");
  });

  it.each([7, "", null, { id: "maya" }])(
    "without a readable mark (%j) belong to the draft in this browser",
    (savedFor) => {
      window.localStorage.setItem(
        "create-flow-kept-cards",
        JSON.stringify([{ copy: copyOf("signal", "words"), savedFor }]),
      );
      window.localStorage.setItem(
        "create-flow-kept-values",
        JSON.stringify([{ id: "trust", words: words("words"), savedFor }]),
      );
      expectFree("words");
      clearCardWordsSavedFor("maya");
      expectFree("words");
      clearCardWordsOf(undefined);
      expectFree(undefined);
    },
  );
});
