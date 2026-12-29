import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const isDatabaseConfiguredMock = vi.fn();
const findUniqueMock = vi.fn();
const updateMock = vi.fn();
const getSessionUserMock = vi.fn();
const browserHoldsClaimForHashMock = vi.fn();
const isRuleAdminMock = vi.fn();

vi.mock("../../lib/server/env", () => ({
  isDatabaseConfigured: () => isDatabaseConfiguredMock(),
}));

vi.mock("../../lib/server/db", () => ({
  prisma: {
    $transaction: async (work: (_tx: unknown) => unknown) =>
      work((await import("../../lib/server/db")).prisma),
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

vi.mock("../../lib/server/ruleAdmins", () => ({
  isRuleAdmin: (...args: unknown[]) => isRuleAdminMock(...args),
}));

import { PATCH } from "../../app/api/rules/[id]/agreement/route";

function makeContext(id: string) {
  return { params: Promise.resolve({ id }) };
}

beforeEach(() => {
  isDatabaseConfiguredMock.mockReset();
  findUniqueMock.mockReset();
  updateMock.mockReset();
  getSessionUserMock.mockReset();
  browserHoldsClaimForHashMock.mockReset();
  isRuleAdminMock.mockReset();
  isDatabaseConfiguredMock.mockReturnValue(true);
  getSessionUserMock.mockResolvedValue({ id: "user-1", email: "a@b.c" });
  browserHoldsClaimForHashMock.mockResolvedValue(false);
  isRuleAdminMock.mockReturnValue(false);
});

describe("PATCH /api/rules/[id]/agreement", () => {
  it("puts the Rule back to not yet agreed when both fields are empty", async () => {
    findUniqueMock.mockResolvedValueOnce({
      id: "r1",
      userId: "user-1",
      claimTokenHash: null,
      visibility: "private",
      stakeholders: [],
    });
    updateMock.mockResolvedValueOnce({
      agreementRecordedAt: null,
      agreementDate: null,
      agreementHow: null,
      agreementChanged: false,
    });
    const res = await PATCH(
      new NextRequest("https://x.test/api/rules/r1/agreement", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ date: "", how: "  " }),
      }),
      makeContext("r1"),
    );
    expect(res.status).toBe(200);
    expect(updateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "r1", deletingSince: null },
        data: expect.objectContaining({
          agreementRecordedAt: null,
          agreementDate: null,
          agreementHow: null,
          agreementChanged: false,
        }),
      }),
    );
    expect(updateMock.mock.calls[0][0].data).not.toHaveProperty("uneditedCopy");
    const body = (await res.json()) as {
      agreement: { recorded: boolean; date: string | null; how: string | null };
    };
    expect(body.agreement).toEqual({
      recorded: false,
      date: null,
      how: null,
      changed: false,
    });
  });

  it("saves one field when the other is empty", async () => {
    findUniqueMock.mockResolvedValueOnce({
      id: "r1",
      userId: "user-1",
      claimTokenHash: null,
      visibility: "private",
      stakeholders: [],
    });
    updateMock.mockResolvedValueOnce({
      agreementRecordedAt: new Date("2026-12-21T00:00:00.000Z"),
      agreementDate: "25 April 2027",
      agreementHow: null,
      agreementChanged: false,
    });
    const res = await PATCH(
      new NextRequest("https://x.test/api/rules/r1/agreement", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ date: "25 April 2027", how: "" }),
      }),
      makeContext("r1"),
    );
    expect(res.status).toBe(200);
    expect(updateMock.mock.calls[0][0].data.agreementRecordedAt).toBeInstanceOf(
      Date,
    );
    const body = (await res.json()) as {
      agreement: { date: string | null; how: string | null };
    };
    expect(body.agreement.date).toBe("25 April 2027");
    expect(body.agreement.how).toBeNull();
  });

  it("returns 401 when unauthenticated", async () => {
    getSessionUserMock.mockResolvedValueOnce(null);
    findUniqueMock.mockResolvedValueOnce({
      id: "r1",
      userId: "user-1",
      claimTokenHash: null,
      visibility: "private",
      stakeholders: [],
    });
    const res = await PATCH(
      new NextRequest("https://x.test/api/rules/r1/agreement", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ date: "25 April 2027" }),
      }),
      makeContext("r1"),
    );
    expect(res.status).toBe(401);
    expect(updateMock).not.toHaveBeenCalled();
  });
});
