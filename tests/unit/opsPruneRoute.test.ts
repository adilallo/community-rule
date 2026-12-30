import { tmpdir } from "node:os";
import path from "node:path";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const isDatabaseConfiguredMock = vi.fn();
const getOpsPruneTokenMock = vi.fn();
const pruneExpiredRecordsMock = vi.fn();
const retryPendingWorkshopInquiryMailMock = vi.fn();

vi.mock("../../lib/server/env", () => ({
  isDatabaseConfigured: () => isDatabaseConfiguredMock(),
  getOpsPruneToken: () => getOpsPruneTokenMock(),
}));

const deleteManyMock = vi.fn();
const queryRawMock = vi.fn();
const executeRawMock = vi.fn();
vi.mock("../../lib/server/db", () => {
  const expired = {
    deleteMany: (...args: unknown[]) => deleteManyMock(...args),
  };
  return {
    prisma: {
      tag: "prisma",
      $queryRaw: (...args: unknown[]) => queryRawMock(...args),
      $executeRaw: (...args: unknown[]) => executeRawMock(...args),
      session: expired,
      magicLinkToken: expired,
      emailChangeToken: expired,
      workshopInquiry: expired,
      deletedRuleInvite: expired,
      publishedRule: { findMany: async () => [] },
    },
  };
});

vi.mock("../../lib/server/pruneExpiredRecords", () => ({
  pruneExpiredRecords: (...args: unknown[]) =>
    pruneExpiredRecordsMock(...args),
}));

vi.mock("../../lib/server/workshopSignup", () => ({
  retryPendingWorkshopInquiryMail: () =>
    retryPendingWorkshopInquiryMailMock(),
}));

import { POST } from "../../app/api/ops/prune/route";
import { logger } from "../../lib/logger";

function post(auth?: string) {
  return new NextRequest("https://x.test/api/ops/prune", {
    method: "POST",
    headers: auth ? { authorization: auth } : undefined,
  });
}

beforeEach(() => {
  isDatabaseConfiguredMock.mockReset();
  getOpsPruneTokenMock.mockReset();
  pruneExpiredRecordsMock.mockReset();
  retryPendingWorkshopInquiryMailMock.mockReset();
  isDatabaseConfiguredMock.mockReturnValue(true);
  pruneExpiredRecordsMock.mockResolvedValue({
    sessions: 1,
    magicLinkTokens: 2,
    emailChangeTokens: 0,
    workshopInquiries: 4,
    unlinkedUploads: 0,
    ownerlessRules: 0,
  });
  retryPendingWorkshopInquiryMailMock.mockResolvedValue(1);
  vi.stubEnv("UPLOAD_ROOT", "/data/uploads");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("POST /api/ops/prune", () => {
  it("returns 404 when the token is unset", async () => {
    getOpsPruneTokenMock.mockReturnValue(null);
    const res = await POST(post("Bearer secret"), undefined);
    expect(res.status).toBe(404);
    expect(pruneExpiredRecordsMock).not.toHaveBeenCalled();
  });

  it("returns 401 when the bearer token does not match", async () => {
    getOpsPruneTokenMock.mockReturnValue("secret");
    const res = await POST(post("Bearer other"), undefined);
    expect(res.status).toBe(401);
    expect(pruneExpiredRecordsMock).not.toHaveBeenCalled();
  });

  it.each([
    ["is not set", ""],
    [
      "names a folder that is not there",
      path.join(tmpdir(), "community-rule-not-mounted"),
    ],
  ])(
    "retries mail and deletes what has no file, then answers 500 when UPLOAD_ROOT %s",
    async (problem, root) => {
      getOpsPruneTokenMock.mockReturnValue("secret");
      vi.stubEnv("UPLOAD_ROOT", root);
      deleteManyMock.mockReset().mockResolvedValue({ count: 0 });
      executeRawMock.mockReset().mockResolvedValue(0);
      const { pruneExpiredRecords } = await vi.importActual<
        typeof import("../../lib/server/pruneExpiredRecords")
      >("../../lib/server/pruneExpiredRecords");
      pruneExpiredRecordsMock.mockImplementation(pruneExpiredRecords);
      const logged = vi.spyOn(logger, "error").mockImplementation(() => {});

      const res = await POST(post("Bearer secret"), undefined);

      expect(res.status).toBe(500);
      expect(retryPendingWorkshopInquiryMailMock).toHaveBeenCalledTimes(1);
      expect(deleteManyMock).toHaveBeenCalledTimes(5);
      expect(executeRawMock).toHaveBeenCalledTimes(1);
      expect(queryRawMock).not.toHaveBeenCalled();
      expect(logged).toHaveBeenCalledWith(
        expect.objectContaining({
          scope: "ops.prune",
          message: expect.stringContaining(`UPLOAD_ROOT ${problem}`),
        }),
      );
      logged.mockRestore();
    },
  );

  it("prunes expired rows when authorized", async () => {
    getOpsPruneTokenMock.mockReturnValue("secret");
    const res = await POST(post("Bearer secret"), undefined);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      ok: true,
      retried: 1,
      sessions: 1,
      magicLinkTokens: 2,
      emailChangeTokens: 0,
      workshopInquiries: 4,
      unlinkedUploads: 0,
      ownerlessRules: 0,
    });
    expect(pruneExpiredRecordsMock).toHaveBeenCalledWith(
      expect.objectContaining({ tag: "prisma" }),
      expect.any(Date),
      expect.objectContaining({ deleteUploadFiles: expect.any(Function) }),
    );
  });
});
