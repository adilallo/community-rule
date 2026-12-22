import { describe, expect, it } from "vitest";
import {
  sharedTermsUsedBySections,
  withSharedTerms,
} from "../../lib/create/sharedTermsSection";
import type { CommunityRuleSection } from "../../app/components/type/CommunityRule/CommunityRule.types";

const LEGAL_TERMS = [
  "our list for binding arbitration",
  "matters outside arbitration",
  "our fair hearing safeguards",
  "the body that appoints for us",
  "the person who caused harm",
] as const;

describe("sharedTermsUsedBySections", () => {
  it("lists none of the legal terms when no legal cards are present", () => {
    const sections: CommunityRuleSection[] = [
      {
        categoryName: "Values",
        entries: [{ title: "Solidarity", body: "Be kind.\n\nShare tools." }],
      },
      {
        categoryName: "Communication",
        entries: [{ title: "Signal", body: "Privacy first." }],
      },
    ];
    const terms = sharedTermsUsedBySections(sections).map((term) => term.term);
    for (const legal of LEGAL_TERMS) {
      expect(terms).not.toContain(legal);
    }
  });

  it("lists each term a legal card uses, plus terms those definitions use", () => {
    const sections: CommunityRuleSection[] = [
      {
        categoryName: "Conflict",
        entries: [
          {
            title: "Binding arbitration",
            body: "For a dispute on our list for binding arbitration, we follow it. It hears none of the matters outside arbitration.",
          },
        ],
      },
    ];
    const terms = sharedTermsUsedBySections(sections).map((term) => term.term);
    expect(terms).toContain("our list for binding arbitration");
    expect(terms).toContain("matters outside arbitration");
  });

  it("includes restorative language when that card names the person who caused harm", () => {
    const sections: CommunityRuleSection[] = [
      {
        categoryName: "Conflict",
        entries: [
          {
            title: "Restorative meeting",
            body: "A restorative meeting asks the person who caused harm to understand what their actions did.",
          },
        ],
      },
    ];
    const terms = sharedTermsUsedBySections(sections).map((term) => term.term);
    expect(terms).toContain("the person who caused harm");
  });
});

describe("withSharedTerms", () => {
  it("omits the Shared terms section when no terms are used", () => {
    const out = withSharedTerms([
      {
        categoryName: "Values",
        entries: [{ title: "Solidarity", body: "Be kind." }],
      },
    ]);
    expect(out.map((section) => section.categoryName)).toEqual(["Values"]);
  });

  it("replaces a stale full Shared terms section with only used terms", () => {
    const out = withSharedTerms([
      {
        categoryName: "Conflict",
        entries: [
          {
            title: "Binding arbitration",
            body: "Follow our list for binding arbitration.",
          },
        ],
      },
      {
        categoryName: "Shared terms",
        entries: LEGAL_TERMS.map((term) => ({ title: term, body: "stale" })),
      },
    ]);
    const shared = out.find((section) => section.categoryName === "Shared terms");
    expect(shared).toBeDefined();
    const titles = shared?.entries.map((entry) => entry.title) ?? [];
    expect(titles).toContain("our list for binding arbitration");
    expect(titles).not.toContain("the person who caused harm");
  });
});
