import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { withWord, type KeptPart, type Words } from "../../lib/keptPart";

const KEY = "zine-test";
const stop: (() => void)[] = [];
/** Copies of the module, since each one has only one part for a key. */
let tabs: (typeof import("../../lib/keptPart"))[];

/** Each call is a tab of its own, open on the same page. */
function openTab(options?: { onRequest?: boolean }): KeptPart<Words> {
  const part = tabs.pop()!.keptWords(KEY, options);
  stop.push(part.subscribe(() => {}));
  return part;
}

const type = (part: KeptPart<Words>, name: string, text: string) =>
  part.update((words) => withWord(words, name, text));
const valueOf = (part: KeptPart<Words>) => part.getSnapshot().value;
const stored = () => {
  const text = window.localStorage.getItem(KEY);
  return text === null ? null : (JSON.parse(text) as unknown);
};
/** What the browser tells every other tab. */
const announce = () =>
  window.dispatchEvent(new StorageEvent("storage", { key: KEY }));

function refuseWrites() {
  return vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new DOMException("full", "QuotaExceededError");
  });
}

beforeEach(async () => {
  window.localStorage.clear();
  tabs = [];
  while (tabs.length < 2) {
    vi.resetModules();
    tabs.push(await import("../../lib/keptPart"));
  }
});

afterEach(() => {
  stop.splice(0).forEach((end) => end());
  vi.restoreAllMocks();
});

describe("a part that stays in the browser", () => {
  it("is empty on the server and in the first render, then has what was typed", () => {
    window.localStorage.setItem(KEY, JSON.stringify({ job: "Keys" }));
    const part = openTab();
    expect(part.getServerSnapshot().value).toEqual({});
    expect(valueOf(part)).toEqual({ job: "Keys" });
  });

  it("stores a change and leaves nothing behind once it is empty again", () => {
    const part = openTab();
    type(part, "job", "Keys");
    expect(stored()).toEqual({ job: "Keys" });
    type(part, "job", "");
    expect(stored()).toBeNull();
  });

  it("removes the stored copy on Clear", () => {
    const part = openTab();
    type(part, "job", "Keys");
    part.clear();
    expect(valueOf(part)).toEqual({});
    expect(stored()).toBeNull();
  });

  it.each(["{", "[1]", '"text"', "null", "7"])(
    "treats damaged data (%s) as an empty part and can write over it",
    (text) => {
      window.localStorage.setItem(KEY, text);
      const part = openTab();
      expect(valueOf(part)).toEqual({});
      type(part, "job", "Keys");
      expect(stored()).toEqual({ job: "Keys" });
    },
  );

  it("does not lose what another tab wrote when no message about it came", () => {
    const first = openTab();
    const second = openTab();
    type(first, "job", "Keys");
    type(second, "term", "A year");
    expect(stored()).toEqual({ job: "Keys", term: "A year" });

    type(first, "job", "Keys and bank login");
    expect(stored()).toEqual({ job: "Keys and bank login", term: "A year" });
  });

  it("shows what another tab typed or cleared", () => {
    const first = openTab();
    const second = openTab();
    type(first, "job", "Keys");
    announce();
    expect(valueOf(second)).toEqual({ job: "Keys" });
    first.clear();
    announce();
    expect(valueOf(second)).toEqual({});
  });

  it("looks again when the browser brings the page back", () => {
    const part = openTab();
    window.localStorage.setItem(KEY, JSON.stringify({ job: "Keys" }));
    window.dispatchEvent(new Event("pageshow"));
    expect(valueOf(part)).toEqual({ job: "Keys" });
  });

  it("keeps working while the storage is full, and stores again after", () => {
    const part = openTab();
    const full = refuseWrites();
    type(part, "job", "Keys");
    window.dispatchEvent(new Event("pageshow"));
    expect(valueOf(part)).toEqual({ job: "Keys" });

    full.mockRestore();
    openTab().update(() => ({ term: "A year" }));
    type(part, "recall", "By vote");
    expect(stored()).toEqual({
      job: "Keys",
      term: "A year",
      recall: "By vote",
    });
  });

  it("keeps what only this tab holds when another tab filled the same field", () => {
    const part = openTab();
    const other = openTab();
    const full = refuseWrites();
    type(part, "job", "Keys");
    full.mockRestore();
    type(other, "job", "Bank login");
    announce();
    expect(valueOf(part)).toEqual({ job: "Keys" });

    type(part, "term", "A year");
    expect(stored()).toEqual({ job: "Keys", term: "A year" });
  });

  it("takes a field another tab changed when it changed only others itself", () => {
    const part = openTab();
    type(part, "job", "Keys");
    const other = openTab();
    const full = refuseWrites();
    type(part, "term", "A year");
    full.mockRestore();
    type(other, "job", "Keys and bank login");
    announce();
    const joined = { job: "Keys and bank login", term: "A year" };
    expect(valueOf(part)).toEqual(joined);

    type(part, "recall", "By vote");
    expect(stored()).toEqual({ ...joined, recall: "By vote" });
  });

  it("keeps working while the browser blocks its storage", () => {
    for (const name of ["getItem", "setItem", "removeItem"] as const) {
      vi.spyOn(Storage.prototype, name).mockImplementation(() => {
        throw new DOMException("blocked", "SecurityError");
      });
    }
    const part = openTab();
    type(part, "job", "Keys");
    expect(valueOf(part)).toEqual({ job: "Keys" });
    part.clear();
    expect(valueOf(part)).toEqual({});
  });
});

describe("a part that is stored on request", () => {
  it("stores nothing until it is asked to, and deletes the copy after", () => {
    const part = openTab({ onRequest: true });
    type(part, "1", "Ana");
    expect(stored()).toBeNull();

    part.save();
    expect(stored()).toEqual({ "1": "Ana" });
    type(part, "2", "Bo");
    expect(stored()).toEqual({ "1": "Ana", "2": "Bo" });

    part.forget();
    expect(stored()).toBeNull();
    expect(part.getSnapshot()).toMatchObject({
      value: { "1": "Ana", "2": "Bo" },
      saves: false,
    });
    type(part, "2", "Cy");
    expect(stored()).toBeNull();
  });

  it("remembers that it was asked, even with nothing written yet", () => {
    openTab({ onRequest: true }).save();
    expect(openTab({ onRequest: true }).getSnapshot().saves).toBe(true);
  });

  it("forgets unsaved answers when the page is left", () => {
    const part = openTab({ onRequest: true });
    type(part, "1", "Ana");
    stop.splice(0).forEach((end) => end());
    expect(valueOf(part)).toEqual({});
  });

  it("says so when the browser will not store it, and keeps the words", () => {
    const part = openTab({ onRequest: true });
    type(part, "1", "Ana");
    refuseWrites();
    part.save();
    expect(part.getSnapshot()).toEqual({
      value: { "1": "Ana" },
      saves: false,
      refused: true,
    });
  });

  it("does not leave an older copy behind when a later save fails", () => {
    const part = openTab({ onRequest: true });
    type(part, "1", "Ana");
    part.save();
    refuseWrites();
    type(part, "1", "Ana and Bo");
    expect(part.getSnapshot()).toMatchObject({ saves: false, refused: true });
    expect(stored()).toBeNull();
  });

  it("does not put another tab's answers over unsaved ones", () => {
    const first = openTab({ onRequest: true });
    const second = openTab({ onRequest: true });
    type(second, "1", "Bo");
    type(first, "1", "Ana");
    type(first, "3", "Femi");
    first.save();
    announce();
    expect(second.getSnapshot()).toMatchObject({
      value: { "1": "Bo" },
      saves: false,
    });
    type(second, "2", "Cy");
    expect(stored()).toEqual({ "1": "Ana", "3": "Femi" });

    second.save();
    const joined = { "1": "Bo", "2": "Cy", "3": "Femi" };
    expect(second.getSnapshot()).toMatchObject({ value: joined, saves: true });
    expect(stored()).toEqual(joined);
    announce();
    expect(first.getSnapshot()).toMatchObject({ value: joined, saves: true });
  });

  it("stops storing in every tab once one of them unticks the box", () => {
    const first = openTab({ onRequest: true });
    type(first, "1", "Ana");
    first.save();
    const second = openTab({ onRequest: true });
    first.forget();
    type(second, "2", "Bo");
    expect(stored()).toBeNull();
    expect(second.getSnapshot()).toMatchObject({
      value: { "1": "Ana", "2": "Bo" },
      saves: false,
    });
  });
});
