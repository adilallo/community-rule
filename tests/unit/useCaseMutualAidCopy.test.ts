import { describe, expect, it } from "vitest";
import useCasesDetail from "../../messages/en/pages/useCasesDetail.json";
import { buildUseCaseSyntheticPost } from "../../lib/useCaseSyntheticPost";

describe("Mutual Aid Colorado story copy", () => {
  const mac = useCasesDetail.mutualAidColorado;

  it("matches the content-page lead, byline, and five body paragraphs", () => {
    expect(mac.banner.description).toBe(
      "Mutual Aid Colorado wrote down how it makes big decisions while each local group keeps its own say.",
    );
    expect(mac.banner.author).toBe("CommunityRule Creative Team");
    expect(mac.banner.date).toBe("2027-02-18");
    expect(mac.bodyMarkdown).toBe(
      [
        "The network grew on relationships, and the core team wanted to keep it that way as more groups joined.",
        "So they wrote down how the network decides. Big questions, like the network’s values or a change in strategy, go to the whole core team and take as long as real agreement takes. Day-to-day logistics sit with the working groups that run them. The volunteers at the print shop order paper without waiting for a statewide meeting, and anything costly or hard to undo comes back to the core.",
        "Membership works the same way. Groups that share the print shop and the supply routes agree to look after them. The core itself is small and grows slowly, by invitation, with a provisional stretch first.",
        "All of it runs on Signal, with one channel for announcements and tactical channels kept clear for drivers. When people disagree, the Conflict ladder has them settle it with as few people as possible.",
        "Writing it down means the next organizer can see how the network works without asking the one person who knows.",
      ].join("\n\n"),
    );
  });

  it("does not call the medics BoCo Street Medics", () => {
    const blob = JSON.stringify(useCasesDetail);
    expect(blob).not.toMatch(/BoCo Street Medics/);
    expect(
      useCasesDetail.boulderCountyStreetMedics.ruleCard.title,
    ).toBe("Boulder County Street Medics");
  });

  it("tells every partner story in the third person, outside its quotes", () => {
    for (const story of [
      useCasesDetail.mutualAidColorado,
      useCasesDetail.foodNotBombs,
      useCasesDetail.boulderCountyStreetMedics,
    ]) {
      const words = [
        story.banner.title,
        story.banner.description,
        story.ruleCard.description,
        story.bodyMarkdown,
      ]
        .join("\n")
        .replace(/“[^”]*”/g, "");
      expect(words).not.toMatch(/\b(we|us|our|ours|I|my)\b/i);
      expect(story.banner.author).toBe("CommunityRule Creative Team");
    }
  });

  it("stores a February 2027 calendar date for the byline", () => {
    const post = buildUseCaseSyntheticPost(
      "mutual-aid-colorado",
      useCasesDetail,
    );
    expect(post.frontmatter.date.startsWith("2027-02")).toBe(true);
  });
});
