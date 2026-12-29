import { describe, expect, it } from "vitest";
import {
  clipCommunityInviteDescription,
  communityInviteInitials,
  communityPossessive,
  inviteRuleCountsLabel,
  inviteRuleCountsSpoken,
} from "../../lib/create/ruleInviteCardMeta";

describe("communityInviteInitials", () => {
  it("uses the first two words", () => {
    expect(communityInviteInitials("Juniper Street Food Share")).toBe("JS");
  });

  it("uses two letters of a single word", () => {
    expect(communityInviteInitials("Garden")).toBe("GA");
  });
});

describe("communityPossessive", () => {
  it("adds a curly ’s when the name does not end in s", () => {
    expect(communityPossessive("Juniper Street Food Share")).toBe(
      "Juniper Street Food Share’s",
    );
  });

  it("adds only a curly apostrophe when the name ends in s", () => {
    expect(communityPossessive("Members")).toBe("Members’");
  });
});

describe("clipCommunityInviteDescription", () => {
  const words = (length: number) => "word ".repeat(60).slice(0, length - 1);

  it("keeps up to 200 characters as they are", () => {
    const full = `${words(200)}.`;
    expect(full).toHaveLength(200);
    expect(clipCommunityInviteDescription(` ${full} `)).toBe(full);
  });

  it.each([
    ["in the middle of a word", `${"word ".repeat(39)}wordless end`, 38],
    ["right after a word", `${"word ".repeat(39)}words and more`, 39],
  ])("ends a longer one after a whole word (%s)", (_where, long, count) => {
    const cut = clipCommunityInviteDescription(long);
    expect(cut.startsWith("word ".repeat(count).trim())).toBe(true);
    expect(long.slice(cut.length - 1)).toMatch(/^\s/);
    expect(cut).toMatch(/\w…$/);
    expect(cut.length).toBeLessThanOrEqual(201);
  });

  it("leaves no comma or period before the dots", () => {
    const long = `${"word ".repeat(38)}word, afterwards more`;
    expect(clipCommunityInviteDescription(long)).toBe(
      `${"word ".repeat(38)}word…`,
    );
  });

  it("cuts one endless word without breaking an emoji", () => {
    expect(clipCommunityInviteDescription("a".repeat(260))).toBe(
      `${"a".repeat(200)}…`,
    );
    expect(clipCommunityInviteDescription(`${"a".repeat(199)}🌱🌱`)).toBe(
      `${"a".repeat(199)}…`,
    );
  });
});

describe("inviteRuleCountsLabel", () => {
  it("counts values and other cards", () => {
    expect(
      inviteRuleCountsLabel({
        sections: [
          {
            categoryName: "Values",
            entries: [
              { title: "Care", body: "We care." },
              { title: "Share", body: "We share." },
              { title: "Listen", body: "We listen." },
            ],
          },
          {
            categoryName: "Communication",
            entries: [{ title: "Open channel", body: "We talk in the hall." }],
          },
          {
            categoryName: "Membership",
            entries: [{ title: "Open admission", body: "Anyone who shares the work." }],
          },
        ],
      }),
    ).toBe("3 VALUES AND 2 AGREEMENTS");
  });

  it("counts titled cards that still have no words", () => {
    expect(
      inviteRuleCountsLabel({
        methodSelections: {
          communication: [
            {
              id: "signal",
              label: "Signal",
              sections: {
                corePrinciple: "",
                logisticsAdmin: "",
                codeOfConduct: "",
              },
            },
          ],
          membership: [
            {
              id: "open-admission",
              label: "Open admission",
              sections: {
                eligibility: "",
                joiningProcess: "",
                expectations: "",
              },
            },
          ],
        },
      }),
    ).toBe("0 VALUES AND 2 AGREEMENTS");
  });
});

describe("inviteRuleCountsSpoken", () => {
  it("uses lowercase words", () => {
    expect(
      inviteRuleCountsSpoken({
        sections: [
          {
            categoryName: "Values",
            entries: [
              { title: "Care", body: "We care." },
              { title: "Share", body: "We share." },
              { title: "Listen", body: "We listen." },
            ],
          },
          {
            categoryName: "Communication",
            entries: [{ title: "Open channel", body: "How we talk." }],
          },
        ],
      }),
    ).toBe("three values and one agreement");
  });
});
