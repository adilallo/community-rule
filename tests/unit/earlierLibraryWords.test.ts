import { describe, expect, it } from "vitest";
import { earlierValueMeanings } from "../../lib/create/earlierLibraryWords";
import coreValues from "../../messages/en/create/customRule/coreValues.json";
import { SAVED_CORE_VALUES } from "../../lib/create/savedCoreValues";
import earlier from "../fixtures/earlierLibraryWords.json";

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

describe("the library's earlier value texts", () => {
  it("are known word for word, each under its own value", () => {
    const known = SAVED_CORE_VALUES.filter(({ id, meaning }) => {
      const earlierMeanings = earlierValueMeanings(id);
      expect(earlierMeanings ?? [], id).not.toContain(meaning);
      return earlierMeanings;
    });
    expect(known).toHaveLength(72);
    for (const [id, meaning] of Object.entries(earlier.valueMeanings)) {
      expect(earlierValueMeanings(id), id).toContain(meaning);
    }
  });

  it.each(["community-care", "a-value-of-their-own", null])(
    "are not made up for %s",
    (id) => {
      expect(earlierValueMeanings(id)).toBeUndefined();
    },
  );
});
