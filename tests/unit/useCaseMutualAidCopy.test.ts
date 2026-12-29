import { describe, expect, it } from "vitest";
import metadata from "../../messages/en/metadata.json";
import press from "../../messages/en/pages/press.json";
import useCasesCompletedRules from "../../messages/en/pages/useCasesCompletedRules.json";
import useCasesDetail from "../../messages/en/pages/useCasesDetail.json";
import { buildUseCaseSyntheticPost } from "../../lib/useCaseSyntheticPost";

describe("Mutual Aid Colorado story copy", () => {
  const mac = useCasesDetail.mutualAidColorado;

  it("matches the content-page lead, byline, and five body paragraphs", () => {
    expect(mac.banner.description).toBe(
      "A small core makes the big decisions and every group runs itself.",
    );
    expect(mac.banner.author).toBe("CommunityRule Creative Team");
    expect(mac.banner.date).toBe("2027-02-18");
    expect(mac.bodyMarkdown).toBe(
      [
        "Mutual Aid Colorado (MAC) connects people, groups and resources across the state. It keeps a directory and a calendar for mutual aid groups in Colorado. It also runs the Atelier, where small groups of people learn and build something together. MAC points people to groups and does not run them.",
        "A small group of people called the core makes the big decisions. Someone in the core posts a plan. It goes ahead if nobody in the core objects within fourteen days. This is called lazy consent. MAC has set roles and is not fully horizontal.",
        "Member groups run themselves. Together they decide how they share supplies and skills. If the core wants to change what a directory listing has to include or what goes on the calendar, groups have fourteen days to say no.",
        "Any mutual aid group in Colorado can apply to be a member. The group and MAC both sign a short agreement. There are no dues, and a group can leave at any time.",
        "People talk day to day on Signal. When they disagree they talk to each other first and can ask the core for support. Someone who was harmed does not have to talk it out first. They can go straight to someone in the core.",
      ].join("\n\n"),
    );
  });

  it("names nothing Mutual Aid Colorado does not run", () => {
    const words = JSON.stringify([
      mac,
      useCasesCompletedRules.mutualAidColorado,
      metadata.useCasesDetail.mutualAidColorado,
      metadata.useCasesCompletedRule.mutualAidColorado,
      press.stories.items.find(({ slug }) => slug === "mutual-aid-colorado"),
    ]);
    expect(words).not.toMatch(/print shop|supply route|warehouse/i);
  });

  it("holds six values and twenty-two agreements in reading order", () => {
    const { sections } = useCasesCompletedRules.mutualAidColorado.document;
    expect(
      sections.map(({ categoryName, entries }) => [
        categoryName,
        entries.length,
      ]),
    ).toEqual([
      ["Values", 6],
      ["Communication", 7],
      ["Membership", 5],
      ["Decision-making", 4],
      ["Conflict management", 6],
    ]);
  });

  it("has its own blue on the story, its card and the Rule, and is alone in it", () => {
    const blue = "var(--color-surface-default-brand-mutual-aid)";
    expect([
      mac.pageBackground,
      mac.ruleCard.backgroundColor,
      useCasesCompletedRules.mutualAidColorado.pageBackground,
    ]).toEqual([blue, `bg-[${blue}]`, blue]);
    expect(
      JSON.stringify([
        useCasesDetail.foodNotBombs,
        useCasesDetail.boulderCountyStreetMedics,
        useCasesCompletedRules.foodNotBombs,
        useCasesCompletedRules.boulderCountyStreetMedics,
      ]),
    ).not.toMatch(/brand-mutual-aid|hasWhiteText/);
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
