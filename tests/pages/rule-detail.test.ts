import { beforeEach, describe, expect, it, vi } from "vitest";
import { emptyRuleAgreement } from "../../lib/ruleAgreement";
import { RULE_VISIBILITY } from "../../lib/ruleVisibility";

const getReadablePublishedRuleMock = vi.fn();
const getSessionUserMock = vi.fn();
const notFoundMock = vi.fn(() => {
  throw new Error("NEXT_NOT_FOUND");
});
const redirectMock = vi.fn((url: string) => {
  throw new Error(`NEXT_REDIRECT:${url}`);
});

vi.mock("next/navigation", () => ({
  notFound: () => notFoundMock(),
  redirect: (url: string) => redirectMock(url),
}));

vi.mock("../../lib/server/publishedRules", () => ({
  getReadablePublishedRule: (...args: unknown[]) =>
    getReadablePublishedRuleMock(...args),
}));

vi.mock("../../lib/server/session", () => ({
  getRuleReader: async () => ({
    user: await getSessionUserMock(),
    isInviteSession: false,
  }),
}));

import PublicRuleDetailPage from "../../app/(marketing)/rules/[id]/page";

function resolvedRule(
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    viewerIsOwner: false,
    viewerIsInvited: false,
    visibility: RULE_VISIBILITY.public_and_featured,
    shareSlug: null,
    hasMaker: true,
    agreement: emptyRuleAgreement(),
    rule: {
      id: "rule-1",
      title: "QA Tenants Union",
      summary: "How we share the building.",
      document: { sections: [] },
      createdAt: new Date("2026-11-01T00:00:00.000Z"),
      updatedAt: new Date("2026-11-01T00:00:00.000Z"),
      isListed: true,
    },
    ...overrides,
  };
}

describe("Rule page at /rules/[id]", () => {
  beforeEach(() => {
    getReadablePublishedRuleMock.mockReset();
    getSessionUserMock.mockReset();
    notFoundMock.mockClear();
    redirectMock.mockClear();
    getSessionUserMock.mockResolvedValue(null);
  });

  it("sends the pen holder to the managed view", async () => {
    getReadablePublishedRuleMock.mockResolvedValue(
      resolvedRule({ viewerIsOwner: true }),
    );
    await expect(
      PublicRuleDetailPage({
        params: Promise.resolve({ id: "rule-1" }),
      }),
    ).rejects.toThrow("NEXT_REDIRECT:/create/completed?ruleId=rule-1");
    expect(redirectMock).toHaveBeenCalledWith(
      "/create/completed?ruleId=rule-1",
    );
  });

  it("sends an invited reader to the invitation view", async () => {
    getReadablePublishedRuleMock.mockResolvedValue(
      resolvedRule({ viewerIsInvited: true }),
    );
    await expect(
      PublicRuleDetailPage({
        params: Promise.resolve({ id: "rule-1" }),
      }),
    ).rejects.toThrow("NEXT_REDIRECT:/invite/rule-1");
    expect(redirectMock).toHaveBeenCalledWith("/invite/rule-1");
  });

  it("404s when a private Rule is not readable", async () => {
    getReadablePublishedRuleMock.mockResolvedValue(null);
    await expect(
      PublicRuleDetailPage({
        params: Promise.resolve({ id: "rule-1" }),
      }),
    ).rejects.toThrow("NEXT_NOT_FOUND");
    expect(notFoundMock).toHaveBeenCalled();
    expect(redirectMock).not.toHaveBeenCalled();
  });

  it("shows the error screen, not a missing Rule, when the visit cannot be logged", async () => {
    getReadablePublishedRuleMock.mockRejectedValue(new Error("not logged"));
    await expect(
      PublicRuleDetailPage({
        params: Promise.resolve({ id: "rule-1" }),
      }),
    ).rejects.toThrow("not logged");
    expect(notFoundMock).not.toHaveBeenCalled();
  });

  it("keeps a public Rule on the reader article for everyone else", async () => {
    getReadablePublishedRuleMock.mockResolvedValue(resolvedRule());
    const result = await PublicRuleDetailPage({
      params: Promise.resolve({ id: "rule-1" }),
    });
    expect(redirectMock).not.toHaveBeenCalled();
    expect(notFoundMock).not.toHaveBeenCalled();
    expect(result).toBeTruthy();
  });
});
