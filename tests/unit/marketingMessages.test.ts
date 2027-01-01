import { describe, expect, it } from "vitest";
import messages from "../../messages/en/index";
import marketingMessages from "../../messages/en/marketing";
import { routeFiles } from "../utils/sourceFiles";
import { setsIn, wordsAt, wordsRead } from "../utils/wordsRead";

const read = wordsRead([
  ...routeFiles("app/(marketing)"),
  ...routeFiles("app/(marketing-case-study)"),
  "app/not-found.tsx",
  "app/error.tsx",
]);

describe("the words sent with every marketing page", () => {
  it("include all that its browser components read", () => {
    const missing = [...read].filter(
      ([key]) =>
        JSON.stringify(wordsAt(marketingMessages, key)) !==
        JSON.stringify(wordsAt(messages, key)),
    );
    expect(missing).toEqual([]);
    expect(read.size).toBeGreaterThan(50);
  });

  it("leave out what none of them reads", () => {
    const unread = setsIn(marketingMessages).filter(
      (set) => ![...read.keys()].some((key) => `${key}.`.startsWith(`${set}.`)),
    );
    expect(unread).toEqual([]);
  });
});
