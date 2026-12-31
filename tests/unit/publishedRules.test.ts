import { beforeEach, describe, expect, it, vi } from "vitest";

const isDatabaseConfiguredMock = vi.fn();
const findUniqueMock = vi.fn();
const rateLimitKeyMock = vi.fn();
const rateLimitCoolingDownMock = vi.fn();
const findManyMock = vi.fn();
const stakeholderFindManyMock = vi.fn();
const stakeholderFindFirstMock = vi.fn();
const browserHoldsClaimForHashMock = vi.fn();
const isRuleAdminMock = vi.fn();
const logAdminRuleReadMock = vi.fn();

vi.mock("../../lib/server/env", () => ({
  isDatabaseConfigured: () => isDatabaseConfiguredMock(),
}));

vi.mock("../../lib/server/rateLimit", () => ({
  rateLimitKey: (...args: unknown[]) => rateLimitKeyMock(...args),
  rateLimitCoolingDown: (...args: unknown[]) =>
    rateLimitCoolingDownMock(...args),
}));

vi.mock("../../lib/server/db", () => ({
  prisma: {
    publishedRule: {
      findUnique: (...args: unknown[]) => findUniqueMock(...args),
      findMany: (...args: unknown[]) => findManyMock(...args),
    },
    ruleStakeholder: {
      findMany: (...args: unknown[]) => stakeholderFindManyMock(...args),
      findFirst: (...args: unknown[]) => stakeholderFindFirstMock(...args),
    },
  },
}));

vi.mock("../../lib/server/guestRuleClaim", () => ({
  browserHoldsClaimForHash: (...args: unknown[]) =>
    browserHoldsClaimForHashMock(...args),
}));

vi.mock("../../lib/server/ruleAdmins", () => ({
  isRuleAdmin: (...args: unknown[]) => isRuleAdminMock(...args),
}));

vi.mock("../../lib/server/adminRuleReadLog", () => ({
  logAdminRuleRead: (...args: unknown[]) => logAdminRuleReadMock(...args),
}));

import {
  getAcceptedStakeholderInviteView,
  getReadablePublishedRule,
  listListedPublishedRules,
  listProfileRulesForUser,
} from "../../lib/server/publishedRules";
import { LISTED_PUBLISHED_RULE_WHERE } from "../../lib/publishedRuleAccess";
import { RULE_VISIBILITY } from "../../lib/ruleVisibility";

function row(overrides: Record<string, unknown> = {}) {
  return {
    id: "owned-1",
    title: "Owned",
    summary: "Hi",
    document: {},
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
    updatedAt: new Date("2026-01-02T00:00:00.000Z"),
    userId: "user-1",
    claimTokenHash: null,
    visibility: RULE_VISIBILITY.private,
    shareSlug: null,
    agreementRecordedAt: null,
    agreementDate: null,
    agreementHow: null,
    agreementChanged: false,
    user: { email: "owner@example.com" },
    stakeholders: [],
    ...overrides,
  };
}

beforeEach(() => {
  isDatabaseConfiguredMock.mockReset();
  findUniqueMock.mockReset();
  findManyMock.mockReset();
  stakeholderFindManyMock.mockReset();
  stakeholderFindFirstMock.mockReset();
  browserHoldsClaimForHashMock.mockReset();
  isRuleAdminMock.mockReset();
  logAdminRuleReadMock.mockReset();
  rateLimitKeyMock.mockReset();
  rateLimitCoolingDownMock.mockReset();
  browserHoldsClaimForHashMock.mockResolvedValue(false);
  isRuleAdminMock.mockReturnValue(false);
  logAdminRuleReadMock.mockResolvedValue(undefined);
  rateLimitKeyMock.mockReturnValue({ ok: true });
  rateLimitCoolingDownMock.mockReturnValue(false);
});

describe("getReadablePublishedRule", () => {
  it("returns listed public-and-featured Rules to anonymous readers", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    findUniqueMock.mockResolvedValueOnce(
      row({ visibility: RULE_VISIBILITY.public_and_featured }),
    );

    const resolved = await getReadablePublishedRule({
      idOrSlug: "owned-1",
      user: null,
      viaShareSlug: false,
      requestPath: "/rules/owned-1",
    });
    expect(resolved?.rule).toMatchObject({
      id: "owned-1",
      title: "Owned",
      isListed: true,
    });
    expect(resolved?.rule).not.toHaveProperty("userId");
    expect(resolved?.rule).not.toHaveProperty("claimTokenHash");
    expect(resolved).not.toHaveProperty("ownerEmail");
    expect(resolved?.agreement).toEqual({
      recorded: false,
      date: null,
      how: null,
      changed: false,
    });
  });

  it.each([
    ["an account", {}, true],
    ["a guest", { userId: null, claimTokenHash: "hash" }, true],
    ["nobody", { userId: null, user: null }, false],
  ])("says whether %s made the Rule, and not who", async (_who, by, hasMaker) => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    findUniqueMock.mockResolvedValueOnce(
      row({ visibility: RULE_VISIBILITY.public_and_featured, ...by }),
    );
    const resolved = await getReadablePublishedRule({
      idOrSlug: "owned-1",
      user: null,
      viaShareSlug: false,
      requestPath: "/rules/owned-1",
    });
    expect(resolved?.hasMaker).toBe(hasMaker);
    expect(JSON.stringify(resolved)).not.toMatch(/hash|user-1|owner@/);
  });

  it("returns the owner their current email and the recorded agreement", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    findUniqueMock.mockResolvedValueOnce(
      row({
        visibility: RULE_VISIBILITY.public_and_featured,
        user: { email: "Pen@Example.com" },
        agreementRecordedAt: new Date("2027-04-25T00:00:00.000Z"),
        agreementDate: "25 April 2027",
        agreementHow: "Show of hands",
        agreementChanged: false,
      }),
    );

    const resolved = await getReadablePublishedRule({
      idOrSlug: "owned-1",
      user: { id: "user-1", email: "pen@example.com" } as never,
      viaShareSlug: false,
      requestPath: "/rules/owned-1",
    });
    expect(resolved?.ownerEmail).toBe("pen@example.com");
    expect(resolved?.agreement).toEqual({
      recorded: true,
      date: "25 April 2027",
      how: "Show of hands",
      changed: false,
    });
  });

  it("hides private Rules from anonymous readers", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    findUniqueMock.mockResolvedValueOnce(row());
    expect(
      await getReadablePublishedRule({
        idOrSlug: "owned-1",
        user: null,
        viaShareSlug: false,
        requestPath: "/rules/owned-1",
      }),
    ).toBeNull();
  });

  it("lets the publishing browser read a private Rule with the guest claim", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    browserHoldsClaimForHashMock.mockResolvedValue(true);
    findUniqueMock.mockResolvedValueOnce(
      row({ userId: null, claimTokenHash: "claim-hash" }),
    );
    const resolved = await getReadablePublishedRule({
      idOrSlug: "owned-1",
      user: null,
      viaShareSlug: false,
      requestPath: "/rules/owned-1",
    });
    expect(resolved?.rule.id).toBe("owned-1");
    expect(resolved?.viewerIsOwner).toBe(true);
    expect(resolved?.viewerIsInvited).toBe(false);
    expect(browserHoldsClaimForHashMock).toHaveBeenCalledWith("claim-hash");
  });

  it("does not treat a guest claim as ownership after the Rule has an owner", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    browserHoldsClaimForHashMock.mockResolvedValue(true);
    findUniqueMock.mockResolvedValueOnce(
      row({ userId: "user-1", claimTokenHash: "claim-hash" }),
    );
    const resolved = await getReadablePublishedRule({
      idOrSlug: "owned-1",
      user: null,
      viaShareSlug: false,
      requestPath: "/rules/owned-1",
    });
    expect(resolved?.viewerIsOwner).toBe(false);
  });

  it("marks an accepted stakeholder as invited and not the owner", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    findUniqueMock.mockResolvedValueOnce(
      row({
        stakeholders: [
          { email: "reader@example.org", userId: "reader-1" },
        ],
      }),
    );
    const resolved = await getReadablePublishedRule({
      idOrSlug: "owned-1",
      user: { id: "reader-1", email: "reader@example.org" } as never,
      viaShareSlug: false,
      requestPath: "/rules/owned-1",
    });
    expect(resolved?.rule.id).toBe("owned-1");
    expect(resolved?.viewerIsOwner).toBe(false);
    expect(resolved?.viewerIsInvited).toBe(true);
  });

  it("does not treat an unused email invite as an accepted reader", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    findUniqueMock.mockResolvedValueOnce(
      row({
        stakeholders: [{ email: "reader@example.org", userId: null }],
      }),
    );
    const resolved = await getReadablePublishedRule({
      idOrSlug: "owned-1",
      user: { id: "reader-1", email: "reader@example.org" } as never,
      viaShareSlug: false,
      requestPath: "/rules/owned-1",
    });
    expect(resolved?.rule.id).toBe("owned-1");
    expect(resolved?.viewerIsInvited).toBe(false);
  });

  it.each([
    ["the account", { id: "reader-1", email: "new@example.org" }, true],
    ["another account", { id: "reader-2", email: "reader@example.org" }, false],
  ])(
    "matches an accepted invitation by its account: %s",
    async (_name, user, opens) => {
      isDatabaseConfiguredMock.mockReturnValue(true);
      findUniqueMock.mockResolvedValueOnce(
        row({
          stakeholders: [{ email: "reader@example.org", userId: "reader-1" }],
        }),
      );
      const resolved = await getReadablePublishedRule({
        idOrSlug: "owned-1",
        user: user as never,
        viaShareSlug: false,
        requestPath: "/rules/owned-1",
      });
      expect(resolved !== null).toBe(opens);
      expect(resolved?.viewerIsInvited ?? false).toBe(opens);
    },
  );

  it("lets the owner read a private Rule by id", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    findUniqueMock.mockResolvedValueOnce(row());
    const resolved = await getReadablePublishedRule({
      idOrSlug: "owned-1",
      user: { id: "user-1", email: "owner@example.org" } as never,
      viaShareSlug: false,
      requestPath: "/rules/owned-1",
    });
    expect(resolved?.rule.id).toBe("owned-1");
    expect(resolved?.viewerIsOwner).toBe(true);
    expect(resolved?.viewerIsInvited).toBe(false);
    expect(resolved?.rule.isListed).toBe(false);
  });

  it("does not treat a shared-by-link Rule as public at /rules/{id}", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    findUniqueMock.mockResolvedValueOnce(
      row({
        visibility: RULE_VISIBILITY.shared_by_link,
        shareSlug: "k7f2-9qxm",
      }),
    );
    expect(
      await getReadablePublishedRule({
        idOrSlug: "owned-1",
        user: null,
        viaShareSlug: false,
        requestPath: "/rules/owned-1",
      }),
    ).toBeNull();
  });

  it("lets anonymous readers of a shared Rule through when the caller already has the id", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    findUniqueMock.mockResolvedValueOnce(
      row({
        visibility: RULE_VISIBILITY.shared_by_link,
        shareSlug: "k7f2-9qxm",
      }),
    );
    const resolved = await getReadablePublishedRule({
      idOrSlug: "owned-1",
      user: null,
      viaShareSlug: true,
      lookup: "id",
      requestPath: "/api/uploads/file-1",
    });
    expect(resolved?.rule.id).toBe("owned-1");
    expect(findUniqueMock).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "owned-1" } }),
    );
  });

  it("lets anonymous readers use the rotating slug", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    findUniqueMock.mockResolvedValueOnce(
      row({
        visibility: RULE_VISIBILITY.shared_by_link,
        shareSlug: "k7f2-9qxm",
      }),
    );
    const resolved = await getReadablePublishedRule({
      idOrSlug: "k7f2-9qxm",
      user: null,
      viaShareSlug: true,
      requestPath: "/r/k7f2-9qxm",
    });
    expect(resolved?.rule.id).toBe("owned-1");
    expect(resolved?.rule.isListed).toBe(false);
    expect(findUniqueMock).toHaveBeenCalledWith(
      expect.objectContaining({ where: { shareSlug: "k7f2-9qxm" } }),
    );
  });

  it("fails an admin read it cannot log, instead of answering as if the Rule were missing", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    isRuleAdminMock.mockReturnValue(true);
    logAdminRuleReadMock.mockRejectedValue(new Error("log table unavailable"));
    findUniqueMock.mockResolvedValueOnce(row());
    await expect(
      getReadablePublishedRule({
        idOrSlug: "owned-1",
        user: { id: "admin-1", email: "admin@example.org" } as never,
        viaShareSlug: false,
        requestPath: "/rules/owned-1",
      }),
    ).rejects.toThrow("log table unavailable");
  });

  it("opens a shared link for visitors and admins while the log cannot be written", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    logAdminRuleReadMock.mockRejectedValue(new Error("log table unavailable"));
    findUniqueMock.mockResolvedValue(
      row({
        visibility: RULE_VISIBILITY.shared_by_link,
        shareSlug: "k7f2-9qxm",
      }),
    );
    for (const isAdmin of [false, true]) {
      isRuleAdminMock.mockReturnValue(isAdmin);
      const resolved = await getReadablePublishedRule({
        idOrSlug: "k7f2-9qxm",
        user: isAdmin
          ? ({ id: "admin-1", email: "admin@example.org" } as never)
          : null,
        viaShareSlug: true,
        requestPath: "/r/k7f2-9qxm",
      });
      expect(resolved?.rule.id).toBe("owned-1");
    }
  });

  it("logs named-admin reads of private Rules", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    isRuleAdminMock.mockReturnValue(true);
    findUniqueMock.mockResolvedValueOnce(row());
    const resolved = await getReadablePublishedRule({
      idOrSlug: "owned-1",
      user: { id: "admin-1", email: "admin@example.org" } as never,
      viaShareSlug: false,
      requestPath: "/rules/owned-1",
    });
    expect(resolved?.viewerIsOwner).toBe(false);
    expect(logAdminRuleReadMock).toHaveBeenCalledWith(
      expect.objectContaining({
        ruleId: "owned-1",
        adminEmail: "admin@example.org",
        path: "/rules/owned-1",
      }),
    );
  });

  it("rate limits failed share-slug lookups", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    findUniqueMock.mockResolvedValueOnce(null);
    expect(
      await getReadablePublishedRule({
        idOrSlug: "k7f2-9qxm",
        user: null,
        viaShareSlug: true,
        requestPath: "/r/k7f2-9qxm",
        failedLookupKey: "203.0.113.8",
      }),
    ).toBeNull();
    expect(rateLimitKeyMock).toHaveBeenCalledWith(
      "share-lookup-miss:203.0.113.8",
      1_000,
    );
  });

  it("does not query when a share-slug miss is still cooling down", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    rateLimitCoolingDownMock.mockReturnValue(true);
    expect(
      await getReadablePublishedRule({
        idOrSlug: "k7f2-9qxm",
        user: null,
        viaShareSlug: true,
        requestPath: "/r/k7f2-9qxm",
        failedLookupKey: "203.0.113.8",
      }),
    ).toBeNull();
    expect(findUniqueMock).not.toHaveBeenCalled();
    expect(rateLimitKeyMock).not.toHaveBeenCalled();
  });

  it("returns null when the miss limit refuses after a lookup", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    findUniqueMock.mockResolvedValueOnce(null);
    rateLimitKeyMock.mockReturnValue({ ok: false, retryAfterMs: 400 });
    expect(
      await getReadablePublishedRule({
        idOrSlug: "k7f2-9qxm",
        user: null,
        viaShareSlug: true,
        requestPath: "/r/k7f2-9qxm",
        failedLookupKey: "203.0.113.8",
      }),
    ).toBeNull();
    expect(findUniqueMock).toHaveBeenCalledTimes(1);
  });
});

describe("listListedPublishedRules", () => {
  it("queries the listed-rule where clause", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    findManyMock.mockResolvedValueOnce([]);

    await listListedPublishedRules(10);

    expect(findManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: LISTED_PUBLISHED_RULE_WHERE,
        take: 10,
      }),
    );
  });

  it("returns null when the database is not configured", async () => {
    isDatabaseConfiguredMock.mockReturnValue(false);
    expect(await listListedPublishedRules(10)).toBeNull();
    expect(findManyMock).not.toHaveBeenCalled();
  });
});

describe("listProfileRulesForUser", () => {
  it("returns null when the database is not configured", async () => {
    isDatabaseConfiguredMock.mockReturnValue(false);
    expect(await listProfileRulesForUser("user-1", 50)).toBeNull();
    expect(findManyMock).not.toHaveBeenCalled();
    expect(stakeholderFindManyMock).not.toHaveBeenCalled();
  });

  it("keeps owned Rules as owner and invited Rules as stakeholder, newest first", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    const owned = {
      id: "owned-1",
      title: "Garden coop",
      summary: "Plots",
      createdAt: new Date("2026-10-01T00:00:00.000Z"),
      updatedAt: new Date("2026-11-01T00:00:00.000Z"),
    };
    const invited = {
      id: "invited-1",
      title: "Hawthorn Row",
      summary: "Seeds",
      createdAt: new Date("2026-09-01T00:00:00.000Z"),
      updatedAt: new Date("2026-11-02T00:00:00.000Z"),
    };
    findManyMock.mockResolvedValueOnce([owned]);
    stakeholderFindManyMock.mockResolvedValueOnce([{ rule: invited }]);

    const listed = await listProfileRulesForUser("user-1", 50);

    expect(stakeholderFindManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: "user-1" },
        distinct: ["ruleId"],
      }),
    );
    expect(listed).toEqual([
      { ...invited, role: "stakeholder", logoUrl: null, surfaceColor: null },
      {
        ...owned,
        role: "owner",
        logoUrl: null,
        surfaceColor: null,
      },
    ]);
  });

  it("lists every Rule when there is no limit", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    const many = (prefix: string) =>
      Array.from({ length: 130 }, (_, i) => ({
        id: `${prefix}-${i}`,
        title: `${prefix} ${i}`,
        summary: null,
        createdAt: new Date("2026-10-01T00:00:00.000Z"),
        updatedAt: new Date("2026-11-01T00:00:00.000Z"),
      }));
    findManyMock.mockResolvedValueOnce(many("owned"));
    stakeholderFindManyMock.mockResolvedValueOnce(
      many("invited").map((rule) => ({ rule })),
    );

    const listed = await listProfileRulesForUser("user-1", null);

    expect(listed).toHaveLength(260);
    expect(findManyMock.mock.lastCall?.[0].take).toBeUndefined();
    expect(stakeholderFindManyMock.mock.lastCall?.[0].take).toBeUndefined();
  });

  it("does not list an invited Rule the person also holds the pen for as stakeholder", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    const owned = {
      id: "same-1",
      title: "Garden coop",
      summary: "Plots",
      createdAt: new Date("2026-10-01T00:00:00.000Z"),
      updatedAt: new Date("2026-11-01T00:00:00.000Z"),
    };
    findManyMock.mockResolvedValueOnce([owned]);
    stakeholderFindManyMock.mockResolvedValueOnce([{ rule: owned }]);

    const listed = await listProfileRulesForUser("user-1", 50);
    expect(listed).toEqual([
      {
        ...owned,
        role: "owner",
        logoUrl: null,
        surfaceColor: null,
      },
    ]);
  });

  it("hands over the logo address and color and nothing else from the document", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    const rule = (id: string, document: unknown) => ({
      id,
      title: id,
      summary: null,
      createdAt: new Date("2026-10-01T00:00:00.000Z"),
      updatedAt: new Date("2026-11-01T00:00:00.000Z"),
      document,
    });
    findManyMock.mockResolvedValueOnce([
      rule("owned-logo", {
        communityAvatarUrl: " /api/uploads/owned ",
        surfaceColor: "hsl(72, 92%, 89%)",
        sections: [{ categoryName: "Private wording" }],
      }),
      rule("owned-blank", {
        communityAvatarUrl: "  ",
        surfaceColor: "url(https://example.org/x)",
      }),
      rule("owned-not-text", { communityAvatarUrl: 7 }),
      rule("owned-no-document", null),
    ]);
    stakeholderFindManyMock.mockResolvedValueOnce([
      {
        rule: rule("invited-logo", {
          communityAvatarUrl: "/api/uploads/invited",
          sections: [],
        }),
      },
    ]);

    const listed = await listProfileRulesForUser("user-1", 50);

    expect(
      Object.fromEntries((listed ?? []).map((r) => [r.id, r.logoUrl])),
    ).toEqual({
      "owned-logo": "/api/uploads/owned",
      "owned-blank": null,
      "owned-not-text": null,
      "owned-no-document": null,
      "invited-logo": "/api/uploads/invited",
    });
    expect((listed ?? []).map((r) => r.surfaceColor).filter(Boolean)).toEqual([
      "hsl(72, 92%, 89%)",
    ]);
    for (const item of listed ?? []) {
      expect(Object.keys(item).sort()).toEqual([
        "createdAt",
        "id",
        "logoUrl",
        "role",
        "summary",
        "surfaceColor",
        "title",
        "updatedAt",
      ]);
    }
  });
});

describe("getAcceptedStakeholderInviteView", () => {
  it("includes owner email, visibility, and agreement", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    stakeholderFindFirstMock.mockResolvedValueOnce({
      invitedBy: { email: "inviter@example.com" },
      rule: {
        id: "owned-1",
        title: "Owned",
        summary: "Hi",
        document: {},
        updatedAt: new Date("2026-01-02T00:00:00.000Z"),
        visibility: RULE_VISIBILITY.shared_by_link,
        agreementRecordedAt: null,
        agreementDate: null,
        agreementHow: null,
        agreementChanged: false,
        user: { email: "Pen@Example.com" },
      },
    });

    const view = await getAcceptedStakeholderInviteView({
      userId: "reader-1",
      ruleId: "owned-1",
    });
    expect(view).toMatchObject({
      ruleId: "owned-1",
      inviterEmail: "inviter@example.com",
      ownerEmail: "pen@example.com",
      visibility: RULE_VISIBILITY.shared_by_link,
      agreement: { recorded: false, date: null, how: null, changed: false },
    });
  });

  it("returns null when the reader is no longer invited", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    stakeholderFindFirstMock.mockResolvedValueOnce(null);
    expect(
      await getAcceptedStakeholderInviteView({
        userId: "reader-1",
        ruleId: "owned-1",
      }),
    ).toBeNull();
  });

  it("does not call a Rule gone when the lookup failed", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    stakeholderFindFirstMock.mockRejectedValueOnce(new Error("unavailable"));
    await expect(
      getAcceptedStakeholderInviteView({
        userId: "reader-1",
        ruleId: "owned-1",
      }),
    ).rejects.toThrow("unavailable");
  });
});

describe("the words an older version stored for changes", () => {
  const document = { sections: [], howToSuggestChanges: "Email Maya" };

  beforeEach(() => isDatabaseConfiguredMock.mockReturnValue(true));

  it.each([
    ["the owner", "user-1"],
    ["another person", "user-2"],
    ["a logged-out reader", null],
  ])("do not reach %s", async (_who, id) => {
    findUniqueMock.mockResolvedValueOnce(
      row({ document, visibility: RULE_VISIBILITY.public_and_featured }),
    );
    const resolved = await getReadablePublishedRule({
      idOrSlug: "owned-1",
      user: id ? ({ id, email: `${id}@example.com` } as never) : null,
      viaShareSlug: false,
      requestPath: "/api/rules/owned-1",
    });
    expect(resolved?.rule.document).toEqual({ sections: [] });
  });

  it("do not reach an invited reader", async () => {
    stakeholderFindFirstMock.mockResolvedValueOnce({
      invitedBy: null,
      rule: row({ document }),
    });
    const view = await getAcceptedStakeholderInviteView({
      userId: "user-2",
      ruleId: "owned-1",
    });
    expect(view?.document).toEqual({ sections: [] });
  });
});

describe("the record of which words came from the library", () => {
  const document = {
    sections: [],
    decisionCardsWithLibrarySteps: ["changing-this-rule"],
    membershipCardsWithLibrarySentences: ["open-admission"],
  };

  beforeEach(() => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    browserHoldsClaimForHashMock.mockResolvedValue(false);
    isRuleAdminMock.mockReturnValue(false);
  });

  async function readAs(userId: string | null) {
    findUniqueMock.mockResolvedValueOnce(
      row({ document, visibility: RULE_VISIBILITY.public_and_featured }),
    );
    const resolved = await getReadablePublishedRule({
      idOrSlug: "owned-1",
      user: userId
        ? ({ id: userId, email: `${userId}@example.com` } as never)
        : null,
      viaShareSlug: false,
      requestPath: "/api/rules/owned-1",
    });
    return resolved?.rule.document;
  }

  it("reaches the owner, who needs it to publish again", async () => {
    expect(await readAs("user-1")).toEqual(document);
  });

  it.each([[null], ["user-2"]])("is left out for reader %s", async (reader) => {
    expect(await readAs(reader)).toEqual({ sections: [] });
  });

  it("is left out of the invited view", async () => {
    stakeholderFindFirstMock.mockResolvedValueOnce({
      invitedBy: null,
      rule: row({ document }),
    });
    const view = await getAcceptedStakeholderInviteView({
      userId: "user-2",
      ruleId: "owned-1",
    });
    expect(view?.document).toEqual({ sections: [] });
  });
});
