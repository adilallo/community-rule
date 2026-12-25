import { describe, expect, it } from "vitest";
import {
  HOW_TO_SUGGEST_CHANGES_MAX,
  howToSuggestChangesSentence,
  tidyHowToSuggestChanges,
  withoutHowToSuggestChanges,
} from "../../lib/create/howToSuggestChanges";

describe("tidyHowToSuggestChanges", () => {
  it.each([[undefined], [null], [7], [["a"]], [{}], ["  \n "]])(
    "reads %j as empty",
    (value) => {
      expect(tidyHowToSuggestChanges(value)).toBe("");
    },
  );

  it("makes one line of it and drops characters that turn text around", () => {
    expect(tidyHowToSuggestChanges(" Email\r\n\tMaya now\u0000 ‮back‬ ")).toBe(
      "Email Maya now back",
    );
  });

  it("cuts long text without leaving half a character", () => {
    const long = `${"a".repeat(HOW_TO_SUGGEST_CHANGES_MAX - 1)}🌱`;
    expect(tidyHowToSuggestChanges(long)).toBe(
      "a".repeat(HOW_TO_SUGGEST_CHANGES_MAX - 1),
    );
  });
});

describe("howToSuggestChangesSentence", () => {
  it.each([
    ["Email Maya", "Email Maya."],
    ["Email Maya.", "Email Maya."],
    ["Ask Maya!", "Ask Maya!"],
    ["Say “I object.”", "Say “I object.”"],
    ["Sundays (at noon)", "Sundays (at noon)."],
    ["", ""],
  ])("ends %j as a sentence", (words, sentence) => {
    expect(howToSuggestChangesSentence({ howToSuggestChanges: words })).toBe(
      sentence,
    );
  });

  it("is empty for Rules finished before the field was there", () => {
    expect(howToSuggestChangesSentence({ sections: [] })).toBe("");
    expect(howToSuggestChangesSentence(null)).toBe("");
  });
});

describe("withoutHowToSuggestChanges", () => {
  it("takes the words out and leaves the stored Rule as it was", () => {
    const stored = { sections: [], howToSuggestChanges: "Email Maya" };
    expect(withoutHowToSuggestChanges(stored)).toEqual({ sections: [] });
    expect(stored.howToSuggestChanges).toBe("Email Maya");
    expect(withoutHowToSuggestChanges(null)).toBeNull();
  });
});
