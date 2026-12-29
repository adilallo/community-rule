import { describe, expect, it } from "vitest";
import { withoutHowToSuggestChanges } from "../../lib/create/howToSuggestChanges";

describe("withoutHowToSuggestChanges", () => {
  it("takes the words out and leaves the stored Rule as it was", () => {
    const stored = { sections: [], howToSuggestChanges: "Email Maya" };
    expect(withoutHowToSuggestChanges(stored)).toEqual({ sections: [] });
    expect(stored.howToSuggestChanges).toBe("Email Maya");
    expect(withoutHowToSuggestChanges(null)).toBeNull();
  });
});
