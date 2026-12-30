import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const isDatabaseConfiguredMock = vi.fn();
const findUniqueMock = vi.fn();
const deleteRuleMock = vi.fn();
const getSessionUserMock = vi.fn();

vi.mock("../../lib/server/env", () => ({
  isDatabaseConfigured: () => isDatabaseConfiguredMock(),
  getRuleAdminEmails: () => [],
}));

vi.mock("../../lib/server/db", () => ({
  prisma: {
    publishedRule: {
      findUnique: (...args: unknown[]) => findUniqueMock(...args),
    },
  },
}));

vi.mock("../../lib/server/session", () => ({
  getSessionUser: () => getSessionUserMock(),
}));

vi.mock("../../lib/server/ruleDeletion", () => ({
  deleteFinishedRule: (_db: unknown, args: unknown) => deleteRuleMock(args),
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
  deleteRuleMock.mockReset();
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
    expect(deleteRuleMock).not.toHaveBeenCalled();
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
    expect(deleteRuleMock).not.toHaveBeenCalled();
  });

  it("lets the finishing browser delete an ownerless guest Rule", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    getSessionUserMock.mockResolvedValue(null);
    vi.mocked(browserHoldsClaimForHash).mockResolvedValueOnce(true);
    findUniqueMock.mockResolvedValueOnce({
      id: "r1",
      userId: null,
      claimTokenHash: "claim-hash",
      stakeholders: [],
    });
    deleteRuleMock.mockResolvedValueOnce({ invitedPeople: false });
    const res = await DELETE(
      new NextRequest("https://x.test/api/rules/r1"),
      makeContext("r1"),
    );
    expect(res.status).toBe(200);
    expect(deleteRuleMock).toHaveBeenCalledWith({
      ruleId: "r1",
      origin: "https://x.test",
    });
  });

  it.each([true, false])(
    "deletes the owner's Rule and says whether people were invited: %s",
    async (invitedPeople) => {
      isDatabaseConfiguredMock.mockReturnValue(true);
      getSessionUserMock.mockResolvedValue({ id: "u1", email: "a@b.c" });
      findUniqueMock.mockResolvedValueOnce({
        id: "r1",
        userId: "u1",
      });
      deleteRuleMock.mockResolvedValueOnce({ invitedPeople });
      const res = await DELETE(
        new NextRequest("https://x.test/api/rules/r1"),
        makeContext("r1"),
      );
      expect(res.status).toBe(200);
      expect(deleteRuleMock).toHaveBeenCalledWith({
      ruleId: "r1",
      origin: "https://x.test",
    });
      expect(await res.json()).toEqual({ ok: true, invitedPeople });
    },
  );

  it("says the Rule was not deleted when its PDF cannot be made", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    getSessionUserMock.mockResolvedValue({ id: "u1", email: "a@b.c" });
    findUniqueMock.mockResolvedValueOnce({ id: "r1", userId: "u1" });
    deleteRuleMock.mockRejectedValueOnce(new Error("no PDF"));
    const res = await DELETE(
      new NextRequest("https://x.test/api/rules/r1"),
      makeContext("r1"),
    );
    expect(res.status).toBe(500);
  });
});
