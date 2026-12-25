import { describe, expect, it } from "vitest";
import { asTodaysLibraryWords } from "../../lib/create/earlierLibraryWords";
import coreValues from "../../messages/en/create/customRule/coreValues.json";

describe("the library's value texts", () => {
  it("say what the value means and name no other value it pulls against", () => {
    for (const { label, meaning } of coreValues.values) {
      expect(meaning, label).not.toMatch(/We acknowledge a tension with/);
      expect(meaning, label).not.toMatch(/ {2}|^\s|\s$/);
      expect(meaning, label).toMatch(/\.$/);
      expect(meaning.length, label).toBeGreaterThan(80);
    }
  });
});

describe("comparing saved words with the library", () => {
  const last =
    " We acknowledge a tension with Reliability (Changing course vs keeping our word).";

  it("takes a saved first draft for the library's words", () => {
    for (const { meaning } of coreValues.values) {
      expect(asTodaysLibraryWords(`${meaning}${last}`)).toBe(meaning);
      expect(asTodaysLibraryWords(meaning)).toBe(meaning);
    }
  });

  it.each([
    `We own up.${last} We talk about it in spring.`,
    "We acknowledge a tension with speed.",
    "We own up. ",
  ])("leaves a community's own words alone: %s", (words) => {
    expect(asTodaysLibraryWords(words)).toBe(words);
  });
});
