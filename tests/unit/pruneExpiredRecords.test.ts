import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { WORKSHOP_INQUIRY_RETENTION_MS } from "../../lib/privacyRetention";
import {
  type PruneStore,
  pruneExpiredRecords,
} from "../../lib/server/pruneExpiredRecords";

const deleteUploadFiles = vi.fn();

function store(counts: {
  sessions?: number;
  magicLinkTokens?: number;
  emailChangeTokens?: number;
  workshopInquiries?: number;
  deletedRuleCopies?: number;
  deletedRuleInviteCodes?: number;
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
  const deletedInviteDeleteMany = vi.fn().mockResolvedValue({
    count: counts.deletedRuleInviteCodes ?? 0,
  });
  const executeRaw = vi.fn().mockResolvedValue(counts.deletedRuleCopies ?? 0);
  const queryRaw = vi.fn().mockResolvedValue([]);
  const transaction = vi.fn();
  return {
    db: {
      $executeRaw: executeRaw,
      $queryRaw: queryRaw,
      $transaction: transaction,
      session: { deleteMany: sessionDeleteMany },
      magicLinkToken: { deleteMany: magicLinkDeleteMany },
      emailChangeToken: { deleteMany: emailChangeDeleteMany },
      ruleStakeholder: { updateMany: inviteUpdateMany },
      workshopInquiry: { deleteMany: workshopDeleteMany },
      deletedRuleInvite: { deleteMany: deletedInviteDeleteMany },
      publishedRule: { findMany: vi.fn().mockResolvedValue([]) },
    } as unknown as PruneStore,
    executeRaw,
    queryRaw,
    transaction,
    sessionDeleteMany,
    magicLinkDeleteMany,
    emailChangeDeleteMany,
    inviteUpdateMany,
    workshopDeleteMany,
    deletedInviteDeleteMany,
  };
}

/** Which files and Rules go is decided in uploadCleanupDatabase.test.ts. */
describe("pruneExpiredRecords", () => {
  beforeEach(() => {
    deleteUploadFiles.mockReset();
    vi.stubEnv("UPLOAD_ROOT", tmpdir());
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("deletes expired tokens and sessions without clearing invite hashes", async () => {
    const now = new Date("2026-11-10T12:00:00.000Z");
    const mocks = store({
      sessions: 2,
      magicLinkTokens: 3,
      emailChangeTokens: 1,
      workshopInquiries: 5,
      deletedRuleCopies: 4,
      deletedRuleInviteCodes: 3,
    });

    const result = await pruneExpiredRecords(mocks.db, now, {
      deleteUploadFiles,
    });

    expect(result).toEqual({
      sessions: 2,
      magicLinkTokens: 3,
      emailChangeTokens: 1,
      workshopInquiries: 5,
      deletedRuleCopies: 4,
      deletedRuleInviteCodes: 3,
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

  it("does not hold up saves when there is nothing to delete", async () => {
    const mocks = store({});
    await pruneExpiredRecords(mocks.db, new Date(), { deleteUploadFiles });
    expect(mocks.queryRaw).toHaveBeenCalledTimes(1);
    expect(mocks.transaction).not.toHaveBeenCalled();
    expect(deleteUploadFiles).not.toHaveBeenCalled();
  });

  it.each([
    ["is not set", ""],
    [
      "names a folder that is not there",
      path.join(tmpdir(), "community-rule-not-mounted"),
    ],
  ])(
    "still deletes what has no file when UPLOAD_ROOT %s",
    async (problem, root) => {
      vi.stubEnv("UPLOAD_ROOT", root);
      const mocks = store({ sessions: 2 });
      await expect(
        pruneExpiredRecords(mocks.db, new Date(), { deleteUploadFiles }),
      ).rejects.toThrow(`UPLOAD_ROOT ${problem}`);
      expect(mocks.sessionDeleteMany).toHaveBeenCalledTimes(1);
      expect(mocks.magicLinkDeleteMany).toHaveBeenCalledTimes(1);
      expect(mocks.emailChangeDeleteMany).toHaveBeenCalledTimes(1);
      expect(mocks.workshopDeleteMany).toHaveBeenCalledTimes(1);
      expect(mocks.executeRaw).toHaveBeenCalledTimes(1);
      expect(mocks.queryRaw).not.toHaveBeenCalled();
      expect(deleteUploadFiles).not.toHaveBeenCalled();
    },
  );

  it("deletes the link code of an invitation to a deleted Rule after 30 days", async () => {
    const mocks = store({});
    await pruneExpiredRecords(mocks.db, new Date("2026-11-30T12:00:00.000Z"), {
      deleteUploadFiles,
    });
    expect(mocks.deletedInviteDeleteMany).toHaveBeenCalledWith({
      where: { deletedAt: { lt: new Date("2026-10-31T12:00:00.000Z") } },
    });
  });

  it("does not look up tokens by hash or email", async () => {
    const mocks = store({});
    await pruneExpiredRecords(mocks.db, new Date(), { deleteUploadFiles });
    const payload = JSON.stringify([
      mocks.sessionDeleteMany.mock.calls,
      mocks.magicLinkDeleteMany.mock.calls,
      mocks.emailChangeDeleteMany.mock.calls,
    ]);
    expect(payload).not.toMatch(/tokenHash|email/);
  });
});
