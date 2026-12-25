import { describe, expect, it, vi } from "vitest";
import { WORKSHOP_INQUIRY_RETENTION_MS } from "../../lib/privacyRetention";
import { GUEST_RULE_CLAIM_MAX_AGE_MS } from "../../lib/server/guestRuleClaim";
import { pruneExpiredRecords } from "../../lib/server/pruneExpiredRecords";

function store(counts: {
  sessions?: number;
  magicLinkTokens?: number;
  emailChangeTokens?: number;
  workshopInquiries?: number;
}) {
  const sessionDeleteMany = vi.fn().mockResolvedValue({
    count: counts.sessions ?? 0,
  });
  const magicLinkDeleteMany = vi.fn().mockResolvedValue({
    count: counts.magicLinkTokens ?? 0,
  });
  const emailChangeDeleteMany = vi.fn().mockResolvedValue({
    count: counts.emailChangeTokens ?? 0,
  });
  const inviteUpdateMany = vi.fn().mockResolvedValue({ count: 0 });
  const workshopDeleteMany = vi.fn().mockResolvedValue({
    count: counts.workshopInquiries ?? 0,
  });
  return {
    db: {
      session: { deleteMany: sessionDeleteMany },
      magicLinkToken: { deleteMany: magicLinkDeleteMany },
      emailChangeToken: { deleteMany: emailChangeDeleteMany },
      ruleStakeholder: { updateMany: inviteUpdateMany },
      workshopInquiry: { deleteMany: workshopDeleteMany },
    },
    sessionDeleteMany,
    magicLinkDeleteMany,
    emailChangeDeleteMany,
    inviteUpdateMany,
    workshopDeleteMany,
  };
}

describe("pruneExpiredRecords", () => {
  it("deletes expired tokens and sessions without clearing invite hashes", async () => {
    const now = new Date("2026-11-10T12:00:00.000Z");
    const mocks = store({
      sessions: 2,
      magicLinkTokens: 3,
      emailChangeTokens: 1,
      workshopInquiries: 5,
    });

    const result = await pruneExpiredRecords(mocks.db, now);

    expect(result).toEqual({
      sessions: 2,
      magicLinkTokens: 3,
      emailChangeTokens: 1,
      workshopInquiries: 5,
      deletedRuleCopies: 0,
      unlinkedUploads: 0,
      ownerlessRules: 0,
    });

    expect(mocks.sessionDeleteMany).toHaveBeenCalledWith({
      where: { expiresAt: { lt: now } },
    });
    expect(mocks.magicLinkDeleteMany).toHaveBeenCalledWith({
      where: { expiresAt: { lt: now } },
    });
    expect(mocks.emailChangeDeleteMany).toHaveBeenCalledWith({
      where: { expiresAt: { lt: now } },
    });
    expect(mocks.inviteUpdateMany).not.toHaveBeenCalled();

    const workshopArg = mocks.workshopDeleteMany.mock.calls[0]?.[0] as {
      where: { createdAt: { lt: Date } };
    };
    expect(
      now.getTime() - workshopArg.where.createdAt.lt.getTime(),
    ).toBe(WORKSHOP_INQUIRY_RETENTION_MS);
  });

  it("deletes unlinked uploads older than a day and ownerless guest Rules", async () => {
    const now = new Date("2026-11-10T12:00:00.000Z");
    const uploadFindMany = vi
      .fn()
      .mockResolvedValueOnce([{ id: "up-1" }])
      .mockResolvedValueOnce([{ id: "logo-1" }]);
    const uploadDeleteMany = vi.fn().mockResolvedValue({ count: 1 });
    const ruleFindMany = vi.fn().mockResolvedValue([{ id: "rule-guest" }]);
    const ruleDeleteMany = vi.fn().mockResolvedValue({ count: 1 });
    const deleteUploadFiles = vi.fn().mockResolvedValue(undefined);
    const mocks = store({});
    const result = await pruneExpiredRecords(
      {
        ...mocks.db,
        upload: {
          findMany: uploadFindMany,
          updateMany: vi.fn(),
          deleteMany: uploadDeleteMany,
        },
        publishedRule: { findMany: ruleFindMany, deleteMany: ruleDeleteMany },
      },
      now,
      { deleteUploadFiles },
    );

    expect(result.unlinkedUploads).toBe(1);
    expect(result.ownerlessRules).toBe(1);
    expect(deleteUploadFiles).toHaveBeenCalledWith(["up-1"]);
    expect(deleteUploadFiles).toHaveBeenCalledWith(["logo-1"]);

    const ruleWhere = ruleFindMany.mock.calls[0]?.[0] as {
      where: {
        userId: null;
        createdAt: { lt: Date };
        seeded?: boolean;
        visibility?: { not: string };
        OR?: unknown;
      };
    };
    expect(ruleWhere.where.userId).toBeNull();
    expect(ruleWhere.where.seeded).toBe(false);
    expect(ruleWhere.where.visibility).toEqual({
      not: "public_and_featured",
    });
    expect(
      now.getTime() - ruleWhere.where.createdAt.lt.getTime(),
    ).toBe(GUEST_RULE_CLAIM_MAX_AGE_MS);
    expect(ruleWhere.where).not.toHaveProperty("claimTokenHash");
    expect(ruleWhere.where.OR).toBeUndefined();
  });

  it("keeps the files a Rule or draft still shows", async () => {
    const uploadDeleteMany = vi.fn().mockResolvedValue({ count: 1 });
    const uploadUpdateMany = vi.fn().mockResolvedValue({ count: 1 });
    const deleteUploadFiles = vi.fn().mockResolvedValue(undefined);
    const queryRaw = vi
      .fn()
      .mockResolvedValueOnce([{ id: "up-shown" }])
      .mockResolvedValueOnce([{ id: "logo-shown" }]);
    const mocks = store({});
    await pruneExpiredRecords(
      {
        ...mocks.db,
        $queryRaw: queryRaw as never,
        upload: {
          findMany: vi
            .fn()
            .mockResolvedValueOnce([{ id: "up-1" }, { id: "up-shown" }])
            .mockResolvedValueOnce([{ id: "logo-1" }, { id: "logo-shown" }]),
          updateMany: uploadUpdateMany,
          deleteMany: uploadDeleteMany,
        },
        publishedRule: {
          findMany: vi.fn().mockResolvedValue([{ id: "rule-guest" }]),
          deleteMany: vi.fn().mockResolvedValue({ count: 1 }),
        },
      },
      new Date(),
      { deleteUploadFiles },
    );

    expect(deleteUploadFiles.mock.calls).toEqual([[["up-1"]], [["logo-1"]]]);
    expect(uploadDeleteMany).toHaveBeenCalledWith({
      where: { id: { in: ["up-1"] } },
    });
    // Unlinked first, or the file's row would go with the guest Rule.
    expect(uploadUpdateMany).toHaveBeenCalledWith({
      where: { id: { in: ["logo-shown"] } },
      data: { ruleId: null },
    });
  });

  it("does not treat a missing claim hash as an immediate delete", async () => {
    const now = new Date("2026-11-10T12:00:00.000Z");
    const ruleFindMany = vi.fn().mockResolvedValue([]);
    const ruleDeleteMany = vi.fn().mockResolvedValue({ count: 0 });
    const mocks = store({});
    await pruneExpiredRecords(
      {
        ...mocks.db,
        publishedRule: { findMany: ruleFindMany, deleteMany: ruleDeleteMany },
      },
      now,
    );
    const where = (
      ruleFindMany.mock.calls[0]?.[0] as {
        where: Record<string, unknown>;
      }
    ).where;
    expect(JSON.stringify(where)).not.toContain("claimTokenHash");
    expect(where).toEqual({
      userId: null,
      deletingSince: null,
      createdAt: { lt: new Date(now.getTime() - GUEST_RULE_CLAIM_MAX_AGE_MS) },
      seeded: false,
      visibility: { not: "public_and_featured" },
    });
    expect(ruleDeleteMany).not.toHaveBeenCalled();
  });

  it("keeps featured, seeded, and unfeatured seeded Rules and deletes a private guest Rule", async () => {
    const now = new Date("2026-11-10T12:00:00.000Z");
    const cutoff = new Date(now.getTime() - GUEST_RULE_CLAIM_MAX_AGE_MS);
    const rows = [
      {
        id: "guest-old",
        userId: null,
        visibility: "private",
        seeded: false,
        createdAt: new Date(cutoff.getTime() - 1),
      },
      {
        id: "pilot-featured",
        userId: null,
        visibility: "public_and_featured",
        seeded: true,
        createdAt: new Date(cutoff.getTime() - 1),
      },
      {
        id: "team-featured",
        userId: null,
        visibility: "public_and_featured",
        seeded: true,
        createdAt: new Date(cutoff.getTime() - 1),
      },
      {
        id: "pilot-unfeatured",
        userId: null,
        visibility: "private",
        seeded: true,
        createdAt: new Date(cutoff.getTime() - 1),
      },
    ];
    const ruleFindMany = vi.fn().mockImplementation(async (args: {
      where: {
        userId: null;
        createdAt: { lt: Date };
        seeded: boolean;
        visibility: { not: string };
      };
    }) => {
      return rows.filter(
        (row) =>
          row.userId === args.where.userId &&
          row.createdAt < args.where.createdAt.lt &&
          row.seeded === args.where.seeded &&
          row.visibility !== args.where.visibility.not,
      );
    });
    const ruleDeleteMany = vi.fn().mockImplementation(async (args: {
      where: { id: { in: string[] } };
    }) => ({ count: args.where.id.in.length }));
    const mocks = store({});
    const result = await pruneExpiredRecords(
      {
        ...mocks.db,
        publishedRule: { findMany: ruleFindMany, deleteMany: ruleDeleteMany },
      },
      now,
    );

    expect(result.ownerlessRules).toBe(1);
    expect(ruleDeleteMany).toHaveBeenCalledWith({
      where: { id: { in: ["guest-old"] }, userId: null, deletingSince: null },
    });
    expect(ruleDeleteMany.mock.calls[0][0].where.id.in).not.toContain(
      "pilot-featured",
    );
    expect(ruleDeleteMany.mock.calls[0][0].where.id.in).not.toContain(
      "team-featured",
    );
    expect(ruleDeleteMany.mock.calls[0][0].where.id.in).not.toContain(
      "pilot-unfeatured",
    );
  });

  it("deletes a PDF after its 30 days, unless someone still waits for it", async () => {
    const now = new Date("2026-11-10T12:00:00.000Z");
    const copyDeleteMany = vi.fn().mockResolvedValue({ count: 2 });
    const mocks = store({});
    const result = await pruneExpiredRecords(
      {
        ...mocks.db,
        deletedRuleCopy: { deleteMany: copyDeleteMany },
        publishedRule: {
          findMany: vi
            .fn()
            .mockImplementation(async ({ where }) =>
              where.deletingSince?.not === null ? [{ id: "waiting" }] : [],
            ),
          deleteMany: vi.fn(),
        },
      },
      now,
    );

    expect(result.deletedRuleCopies).toBe(2);
    expect(copyDeleteMany).toHaveBeenCalledWith({
      where: { expiresAt: { lt: now }, ruleId: { notIn: ["waiting"] } },
    });
  });

  it("does not look up tokens by hash or email", async () => {
    const mocks = store({});
    await pruneExpiredRecords(mocks.db, new Date());
    const payload = JSON.stringify([
      mocks.sessionDeleteMany.mock.calls,
      mocks.magicLinkDeleteMany.mock.calls,
      mocks.emailChangeDeleteMany.mock.calls,
    ]);
    expect(payload).not.toMatch(/tokenHash|email/);
  });
});
