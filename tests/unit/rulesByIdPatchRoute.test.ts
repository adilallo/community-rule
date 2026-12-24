import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const isDatabaseConfiguredMock = vi.fn();
const findUniqueMock = vi.fn();
const updateMock = vi.fn();
const getSessionUserMock = vi.fn();
const browserHoldsClaimForHashMock = vi.fn();

vi.mock("../../lib/server/env", () => ({
  isDatabaseConfigured: () => isDatabaseConfiguredMock(),
  getRuleAdminEmails: () => [],
}));

vi.mock("../../lib/server/db", () => ({
  prisma: {
    publishedRule: {
      findUnique: (...args: unknown[]) => findUniqueMock(...args),
      update: (...args: unknown[]) => updateMock(...args),
    },
  },
}));

vi.mock("../../lib/server/session", () => ({
  getSessionUser: () => getSessionUserMock(),
}));

vi.mock("../../lib/server/guestRuleClaim", () => ({
  browserHoldsClaimForHash: (...args: unknown[]) =>
    browserHoldsClaimForHashMock(...args),
}));

vi.mock("../../lib/server/uploads/linkUploads", () => ({
  linkUploadsToRule: vi.fn().mockResolvedValue(undefined),
}));

import { PATCH } from "../../app/api/rules/[id]/route";
import { linkUploadsToRule } from "../../lib/server/uploads/linkUploads";

function makeContext(id: string) {
  return { params: Promise.resolve({ id }) };
}

const patchBody = {
  title: "Updated",
  summary: "Context",
  document: { sections: [], coreValues: [] },
};

beforeEach(() => {
  isDatabaseConfiguredMock.mockReset();
  findUniqueMock.mockReset();
  updateMock.mockReset();
  getSessionUserMock.mockReset();
  browserHoldsClaimForHashMock.mockReset();
  vi.mocked(linkUploadsToRule).mockClear();
  getSessionUserMock.mockResolvedValue({ id: "user-1", email: "a@b.c" });
  browserHoldsClaimForHashMock.mockResolvedValue(false);
});

describe("PATCH /api/rules/[id]", () => {
  it("returns 401 when unauthenticated", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    getSessionUserMock.mockResolvedValueOnce(null);
    const res = await PATCH(
      new NextRequest("https://x.test/api/rules/r1", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: "T",
          summary: null,
          document: { sections: [] },
        }),
      }),
      makeContext("r1"),
    );
    expect(res.status).toBe(401);
    expect(updateMock).not.toHaveBeenCalled();
  });

  it("returns 403 when the rule belongs to another user", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    findUniqueMock.mockResolvedValueOnce({
      id: "r1",
      userId: "other",
      claimTokenHash: null,
      visibility: "public_and_featured",
      stakeholders: [],
    });
    const res = await PATCH(
      new NextRequest("https://x.test/api/rules/r1", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: "T",
          summary: null,
          document: { sections: [] },
        }),
      }),
      makeContext("r1"),
    );
    expect(res.status).toBe(403);
    expect(updateMock).not.toHaveBeenCalled();
  });

  it("updates the rule when owner matches", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    findUniqueMock.mockResolvedValueOnce({
      id: "r1",
      userId: "user-1",
    });
    updateMock.mockResolvedValueOnce({});
    const res = await PATCH(
      new NextRequest("https://x.test/api/rules/r1", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: "Updated",
          summary: "Context",
          document: { sections: [], coreValues: [] },
        }),
      }),
      makeContext("r1"),
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { ok: boolean };
    expect(body.ok).toBe(true);
    expect(updateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "r1" },
        data: expect.objectContaining({
          title: "Updated",
          summary: "Context",
          orgType: null,
          communityLocation: null,
        }),
      }),
    );
  });

  it("updates an unclaimed rule when this browser holds the claim", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    getSessionUserMock.mockResolvedValueOnce(null);
    browserHoldsClaimForHashMock.mockResolvedValueOnce(true);
    findUniqueMock.mockResolvedValueOnce({
      id: "r1",
      userId: null,
      claimTokenHash: "claim-hash",
    });
    updateMock.mockResolvedValueOnce({});
    const res = await PATCH(
      new NextRequest("https://x.test/api/rules/r1", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(patchBody),
      }),
      makeContext("r1"),
    );
    expect(res.status).toBe(200);
    expect(browserHoldsClaimForHashMock).toHaveBeenCalledWith("claim-hash");
    expect(updateMock).toHaveBeenCalled();
    expect(linkUploadsToRule).toHaveBeenCalledWith(
      expect.objectContaining({ ruleId: "r1", userId: null }),
    );
  });

  it("returns 401 when a guest does not hold the claim", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    getSessionUserMock.mockResolvedValueOnce(null);
    browserHoldsClaimForHashMock.mockResolvedValueOnce(false);
    findUniqueMock.mockResolvedValueOnce({
      id: "r1",
      userId: null,
      claimTokenHash: "claim-hash",
    });
    const res = await PATCH(
      new NextRequest("https://x.test/api/rules/r1", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(patchBody),
      }),
      makeContext("r1"),
    );
    expect(res.status).toBe(401);
    expect(updateMock).not.toHaveBeenCalled();
  });
});
