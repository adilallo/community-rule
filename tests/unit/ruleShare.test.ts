import { beforeEach, describe, expect, it, vi } from "vitest";
import { RULE_VISIBILITY } from "../../lib/ruleVisibility";

const findUniqueMock = vi.fn();
const updateMock = vi.fn();
const isRuleAdminMock = vi.fn();
const allocateShareSlugMock = vi.fn();

vi.mock("../../lib/server/db", () => ({
  prisma: {
    $transaction: async (work: (_tx: unknown) => unknown) =>
      work((await import("../../lib/server/db")).prisma),
    publishedRule: {
      findUnique: (...args: unknown[]) => findUniqueMock(...args),
      update: (...args: unknown[]) => updateMock(...args),
    },
    adminRuleReadLog: { create: vi.fn() },
  },
}));

vi.mock("../../lib/server/ruleAdmins", () => ({
  isRuleAdmin: (...args: unknown[]) => isRuleAdminMock(...args),
}));

vi.mock("../../lib/server/shareSlug", () => ({
  allocateShareSlug: (...args: unknown[]) => allocateShareSlugMock(...args),
}));

import {
  getOwnedRuleShareSettings,
  patchOwnedRuleShare,
} from "../../lib/server/ruleShare";

const LAST_CHANGED = new Date("2027-04-25T12:00:00.000Z");
const owner = { id: "user-1", email: "owner@example.org" } as never;

function row(overrides: Record<string, unknown> = {}) {
  return {
    id: "rule-1",
    title: "Juniper Street Food Share",
    userId: "user-1",
    visibility: RULE_VISIBILITY.private,
    shareSlug: null,
    updatedAt: LAST_CHANGED,
    stakeholders: [],
    ...overrides,
  };
}

beforeEach(() => {
  findUniqueMock.mockReset();
  updateMock.mockReset();
  isRuleAdminMock.mockReset();
  allocateShareSlugMock.mockReset();
  isRuleAdminMock.mockReturnValue(false);
  updateMock.mockResolvedValue({});
});

describe("patchOwnedRuleShare", () => {
  it("allocates a new slug when turning a private Rule on", async () => {
    findUniqueMock
      .mockResolvedValueOnce(row())
      .mockResolvedValueOnce(
        row({
          visibility: RULE_VISIBILITY.shared_by_link,
          shareSlug: "k7f2-9qxm",
        }),
      );
    allocateShareSlugMock.mockResolvedValueOnce("k7f2-9qxm");

    const result = await patchOwnedRuleShare({
      ruleId: "rule-1",
      user: owner,
      origin: "https://communityrule.info",
      requestPath: "/api/rules/rule-1/share",
      visibility: "shared_by_link",
      communityAgreed: true,
    });

    expect(result.ok).toBe(true);
    expect(allocateShareSlugMock).toHaveBeenCalledTimes(1);
    expect(updateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          visibility: RULE_VISIBILITY.shared_by_link,
          shareSlug: "k7f2-9qxm",
          updatedAt: LAST_CHANGED,
        },
      }),
    );
  });

  it("requires community agreement the first time a link turns on", async () => {
    findUniqueMock.mockResolvedValueOnce(row());
    const result = await patchOwnedRuleShare({
      ruleId: "rule-1",
      user: owner,
      origin: "https://communityrule.info",
      requestPath: "/api/rules/rule-1/share",
      visibility: "shared_by_link",
    });
    expect(result).toEqual({ ok: false, reason: "community_agreed" });
    expect(updateMock).not.toHaveBeenCalled();
  });

  it("forbids the owner from setting public and featured", async () => {
    findUniqueMock.mockResolvedValueOnce(row());
    const result = await patchOwnedRuleShare({
      ruleId: "rule-1",
      user: owner,
      origin: "https://communityrule.info",
      requestPath: "/api/rules/rule-1/share",
      visibility: RULE_VISIBILITY.public_and_featured,
    });
    expect(result).toEqual({ ok: false, reason: "forbidden" });
    expect(updateMock).not.toHaveBeenCalled();
  });

  it("lets a named admin set public and featured", async () => {
    isRuleAdminMock.mockReturnValue(true);
    const admin = { id: "admin-1", email: "ops@example.org" } as never;
    findUniqueMock
      .mockResolvedValueOnce(row())
      .mockResolvedValueOnce(
        row({
          visibility: RULE_VISIBILITY.public_and_featured,
          user: { email: "owner@example.org" },
        }),
      );

    const result = await patchOwnedRuleShare({
      ruleId: "rule-1",
      user: admin,
      origin: "https://communityrule.info",
      requestPath: "/api/rules/rule-1/share",
      visibility: RULE_VISIBILITY.public_and_featured,
    });

    expect(result.ok).toBe(true);
    expect(updateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          visibility: RULE_VISIBILITY.public_and_featured,
          shareSlug: null,
          updatedAt: LAST_CHANGED,
        },
      }),
    );
  });

  it("allocates a new slug after a link is turned off and on again", async () => {
    findUniqueMock
      .mockResolvedValueOnce(row())
      .mockResolvedValueOnce(
        row({
          visibility: RULE_VISIBILITY.shared_by_link,
          shareSlug: "abcd-efgh",
        }),
      );
    allocateShareSlugMock.mockResolvedValueOnce("abcd-efgh");

    const first = await patchOwnedRuleShare({
      ruleId: "rule-1",
      user: owner,
      origin: "https://communityrule.info",
      requestPath: "/api/rules/rule-1/share",
      visibility: "shared_by_link",
      communityAgreed: true,
    });
    expect(first.ok).toBe(true);

    findUniqueMock
      .mockResolvedValueOnce(
        row({
          visibility: RULE_VISIBILITY.shared_by_link,
          shareSlug: "abcd-efgh",
        }),
      )
      .mockResolvedValueOnce(row());
    const off = await patchOwnedRuleShare({
      ruleId: "rule-1",
      user: owner,
      origin: "https://communityrule.info",
      requestPath: "/api/rules/rule-1/share",
      visibility: "private",
    });
    expect(off.ok).toBe(true);

    findUniqueMock
      .mockResolvedValueOnce(row())
      .mockResolvedValueOnce(
        row({
          visibility: RULE_VISIBILITY.shared_by_link,
          shareSlug: "wxyz-1234",
        }),
      );
    allocateShareSlugMock.mockResolvedValueOnce("wxyz-1234");
    const second = await patchOwnedRuleShare({
      ruleId: "rule-1",
      user: owner,
      origin: "https://communityrule.info",
      requestPath: "/api/rules/rule-1/share",
      visibility: "shared_by_link",
      communityAgreed: true,
    });
    expect(second.ok).toBe(true);
    expect(allocateShareSlugMock).toHaveBeenCalledTimes(2);
    expect(updateMock).toHaveBeenLastCalledWith(
      expect.objectContaining({
        data: {
          visibility: RULE_VISIBILITY.shared_by_link,
          shareSlug: "wxyz-1234",
          updatedAt: LAST_CHANGED,
        },
      }),
    );
  });

  it("clears the slug when the link is turned off", async () => {
    findUniqueMock
      .mockResolvedValueOnce(
        row({
          visibility: RULE_VISIBILITY.shared_by_link,
          shareSlug: "k7f2-9qxm",
        }),
      )
      .mockResolvedValueOnce(row());

    const result = await patchOwnedRuleShare({
      ruleId: "rule-1",
      user: owner,
      origin: "https://communityrule.info",
      requestPath: "/api/rules/rule-1/share",
      visibility: "private",
    });

    expect(result.ok).toBe(true);
    expect(updateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          visibility: RULE_VISIBILITY.private,
          shareSlug: null,
          updatedAt: LAST_CHANGED,
          exportTokenVersion: { increment: 1 },
        },
      }),
    );
  });
});

describe("getOwnedRuleShareSettings", () => {
  const address = "owner@example.org";

  it.each([
    ["the owner's address without an account", address, null, false],
    ["the owner's address and account", address, "user-1", false],
    ["the owner's address with another account", address, "user-2", true],
    ["another address without an account", "reader@example.org", null, true],
    ["another address with an account", "reader@example.org", "user-2", true],
    [
      "another address with the owner's account",
      "reader@example.org",
      "user-1",
      true,
    ],
  ])("lists a reader with %s", async (_name, email, userId, shown) => {
    findUniqueMock.mockResolvedValueOnce(
      row({
        user: { email: address },
        stakeholders: [
          { id: "st-1", email, userId, acceptedAt: null, sendingAt: null },
        ],
      }),
    );

    const settings = await getOwnedRuleShareSettings({
      ruleId: "rule-1",
      user: owner,
      origin: "https://communityrule.info",
      requestPath: "/api/rules/rule-1/share",
    });

    expect(settings).toMatchObject({
      ownerEmail: address,
      readers: shown ? [{ id: "st-1", email }] : [],
    });
  });

  it("shows someone who accepted and asked for a new link as a reader", async () => {
    findUniqueMock.mockResolvedValueOnce(
      row({
        user: { email: address },
        stakeholders: [
          {
            id: "st-1",
            email: "reader@example.org",
            userId: "user-2",
            acceptedAt: null,
            sendingAt: new Date(0),
          },
        ],
      }),
    );

    const settings = await getOwnedRuleShareSettings({
      ruleId: "rule-1",
      user: owner,
      origin: "https://communityrule.info",
      requestPath: "/api/rules/rule-1/share",
    });

    expect((settings as { readers: object[] }).readers[0]).not.toHaveProperty(
      "invite",
    );
  });
});
