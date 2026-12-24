import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const isDatabaseConfiguredMock = vi.fn();
const findUniqueMock = vi.fn();
const deleteMock = vi.fn();
const getSessionUserMock = vi.fn();

vi.mock("../../lib/server/env", () => ({
  isDatabaseConfigured: () => isDatabaseConfiguredMock(),
  getRuleAdminEmails: () => [],
}));

vi.mock("../../lib/server/db", () => ({
  prisma: {
    publishedRule: {
      findUnique: (...args: unknown[]) => findUniqueMock(...args),
      delete: (...args: unknown[]) => deleteMock(...args),
    },
  },
}));

vi.mock("../../lib/server/session", () => ({
  getSessionUser: () => getSessionUserMock(),
}));

vi.mock("../../lib/server/uploads/deleteUploadedFiles", () => ({
  deleteUploadsForRule: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("../../lib/server/guestRuleClaim", () => ({
  browserHoldsClaimForHash: vi.fn().mockResolvedValue(false),
}));

import { DELETE } from "../../app/api/rules/[id]/route";
import { browserHoldsClaimForHash } from "../../lib/server/guestRuleClaim";

function makeContext(id: string) {
  return { params: Promise.resolve({ id }) };
}

beforeEach(() => {
  isDatabaseConfiguredMock.mockReset();
  findUniqueMock.mockReset();
  deleteMock.mockReset();
  getSessionUserMock.mockReset();
  vi.mocked(browserHoldsClaimForHash).mockReset();
  vi.mocked(browserHoldsClaimForHash).mockResolvedValue(false);
});

describe("DELETE /api/rules/[id]", () => {
  it("returns 401 when not signed in and this browser does not hold the claim", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    getSessionUserMock.mockResolvedValue(null);
    findUniqueMock.mockResolvedValueOnce({
      id: "r1",
      userId: "u1",
      claimTokenHash: null,
    });
    const res = await DELETE(
      new NextRequest("https://x.test/api/rules/r1"),
      makeContext("r1"),
    );
    expect(res.status).toBe(401);
    expect(deleteMock).not.toHaveBeenCalled();
  });

  it("returns 404 when the rule does not exist", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    getSessionUserMock.mockResolvedValue({ id: "u1", email: "a@b.c" });
    findUniqueMock.mockResolvedValueOnce(null);
    const res = await DELETE(
      new NextRequest("https://x.test/api/rules/missing"),
      makeContext("missing"),
    );
    expect(res.status).toBe(404);
  });

  it("returns 403 when the rule is owned by another user", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    getSessionUserMock.mockResolvedValue({ id: "u1", email: "a@b.c" });
    findUniqueMock.mockResolvedValueOnce({
      id: "r1",
      userId: "other",
      claimTokenHash: null,
      visibility: "public_and_featured",
      stakeholders: [],
    });
    const res = await DELETE(
      new NextRequest("https://x.test/api/rules/r1"),
      makeContext("r1"),
    );
    expect(res.status).toBe(403);
    expect(deleteMock).not.toHaveBeenCalled();
  });

  it("lets the finishing browser delete an ownerless guest Rule", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    getSessionUserMock.mockResolvedValue(null);
    vi.mocked(browserHoldsClaimForHash).mockResolvedValueOnce(true);
    findUniqueMock.mockResolvedValueOnce({
      id: "r1",
      userId: null,
      claimTokenHash: "claim-hash",
    });
    deleteMock.mockResolvedValueOnce(undefined);
    const res = await DELETE(
      new NextRequest("https://x.test/api/rules/r1"),
      makeContext("r1"),
    );
    expect(res.status).toBe(200);
    expect(deleteMock).toHaveBeenCalledWith({ where: { id: "r1" } });
  });

  it("deletes and returns 200 when the user owns the rule", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    getSessionUserMock.mockResolvedValue({ id: "u1", email: "a@b.c" });
    findUniqueMock.mockResolvedValueOnce({
      id: "r1",
      userId: "u1",
    });
    deleteMock.mockResolvedValueOnce(undefined);
    const res = await DELETE(
      new NextRequest("https://x.test/api/rules/r1"),
      makeContext("r1"),
    );
    expect(res.status).toBe(200);
    expect(deleteMock).toHaveBeenCalledWith({ where: { id: "r1" } });
    const body = (await res.json()) as { ok: boolean };
    expect(body.ok).toBe(true);
  });
});
