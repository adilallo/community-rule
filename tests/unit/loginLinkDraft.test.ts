import type { RuleDraft } from "@prisma/client";
import { describe, expect, it } from "vitest";
import { linkDraftOutcome } from "../../lib/server/loginLinkDraft";

const SAVED_AT = new Date("2026-12-20T10:00:00.000Z");

function accountDraft(payload: Record<string, string>): RuleDraft {
  return {
    id: "d1",
    userId: "u1",
    payload,
    updatedAt: SAVED_AT,
  };
}

describe("what a login link's draft does to the account's draft", () => {
  it.each([
    [
      "saves it when the account has none",
      { title: "Oak Street" },
      null,
      "save",
    ],
    [
      "asks when the account holds another community",
      { title: "Oak Street" },
      { title: "Mill Lane" },
      "ask",
    ],
    [
      "leaves the account's alone when the link holds no answers",
      { currentStep: "review", communitySaveEmail: "ana@example.org" },
      { title: "Mill Lane" },
      "keep",
    ],
    [
      "saves it over a draft without answers",
      { title: "Oak Street" },
      { currentStep: "review" },
      "save",
    ],
    [
      "saves it when both hold the same answers",
      {
        title: "Oak Street",
        currentStep: "review",
        communitySaveEmail: "ana@example.org",
      },
      { title: "Oak Street", currentStep: "community-name" },
      "save",
    ],
    [
      "saves a later copy of the same draft",
      {
        title: "Oak Street Garden",
        serverDraftRevision: SAVED_AT.toISOString(),
      },
      { title: "Oak Street" },
      "save",
    ],
    [
      "asks when the account's draft was saved again since that copy",
      {
        title: "Oak Street Garden",
        serverDraftRevision: "2026-12-19T10:00:00.000Z",
      },
      { title: "Oak Street" },
      "ask",
    ],
  ] as const)("%s", (_, link, account, outcome) => {
    expect(
      linkDraftOutcome(link, account && accountDraft({ ...account })),
    ).toBe(outcome);
  });
});
