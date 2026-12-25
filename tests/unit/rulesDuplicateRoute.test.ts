import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const isDatabaseConfiguredMock = vi.fn();
const findUniqueMock = vi.fn();
const findManyMock = vi.fn();
const createMock = vi.fn();
const lockMock = vi.fn();
const deleteMock = vi.fn();
const getSessionUserMock = vi.fn();

vi.mock("../../lib/server/env", () => ({
  isDatabaseConfigured: () => isDatabaseConfiguredMock(),
  getRuleAdminEmails: () => [],
}));

vi.mock("../../lib/server/db", () => ({
  prisma: {
    $transaction: (run: (_tx: unknown) => unknown) =>
      run({
        $executeRaw: (...args: unknown[]) => lockMock(...args),
        publishedRule: {
          findMany: (...args: unknown[]) => findManyMock(...args),
          create: (...args: unknown[]) => createMock(...args),
        },
      }),
    publishedRule: {
      findUnique: (...args: unknown[]) => findUniqueMock(...args),
      delete: (...args: unknown[]) => deleteMock(...args),
      count: vi.fn().mockResolvedValue(0),
    },
  },
}));

vi.mock("../../lib/server/session", () => ({
  getSessionUser: () => getSessionUserMock(),
}));

vi.mock("../../lib/server/uploads/copyNamedUploads", () => ({
  copyNamedUploadsForRule: vi.fn().mockResolvedValue({}),
}));

import { POST } from "../../app/api/rules/[id]/duplicate/route";
import { copyNamedUploadsForRule } from "../../lib/server/uploads/copyNamedUploads";

function makeContext(id: string) {
  return { params: Promise.resolve({ id }) };
}

beforeEach(() => {
  isDatabaseConfiguredMock.mockReset();
  findUniqueMock.mockReset();
  findManyMock.mockReset();
  findManyMock.mockResolvedValue([]);
  createMock.mockReset();
  lockMock.mockReset();
  deleteMock.mockReset();
  getSessionUserMock.mockReset();
  deleteMock.mockResolvedValue({});
  vi.mocked(copyNamedUploadsForRule).mockReset();
  vi.mocked(copyNamedUploadsForRule).mockResolvedValue({});
});

describe("POST /api/rules/[id]/duplicate", () => {
  it("returns 401 when not signed in", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    getSessionUserMock.mockResolvedValue(null);
    const res = await POST(
      new NextRequest("https://x.test/api/rules/r1/duplicate"),
      makeContext("r1"),
    );
    expect(res.status).toBe(401);
  });

  it("returns 404 when the source rule does not exist", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    getSessionUserMock.mockResolvedValue({ id: "u1", email: "a@b.c" });
    findUniqueMock.mockResolvedValueOnce(null);
    const res = await POST(
      new NextRequest("https://x.test/api/rules/missing/duplicate"),
      makeContext("missing"),
    );
    expect(res.status).toBe(404);
  });

  it("returns 403 when the user does not own the source rule", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    getSessionUserMock.mockResolvedValue({ id: "u1", email: "a@b.c" });
    findUniqueMock.mockResolvedValueOnce({
      id: "r1",
      userId: "other",
      claimTokenHash: null,
      visibility: "public_and_featured",
      stakeholders: [],
      title: "T",
      summary: null,
      document: {},
    });
    const res = await POST(
      new NextRequest("https://x.test/api/rules/r1/duplicate"),
      makeContext("r1"),
    );
    expect(res.status).toBe(403);
    expect(createMock).not.toHaveBeenCalled();
  });

  it("returns 201-style 200 with the new rule when duplicate succeeds", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    getSessionUserMock.mockResolvedValue({ id: "u1", email: "a@b.c" });
    findUniqueMock.mockResolvedValueOnce({
      id: "r1",
      userId: "u1",
      title: "Original",
      summary: "S",
      document: { x: 1 },
    });
    createMock.mockResolvedValueOnce({
      id: "r2",
      title: "Original 2",
      summary: "S",
      createdAt: new Date("2026-01-01T00:00:00Z"),
      updatedAt: new Date("2026-01-01T00:00:00Z"),
    });
    const res = await POST(
      new NextRequest("https://x.test/api/rules/r1/duplicate"),
      makeContext("r1"),
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { rule: { id: string; title: string } };
    expect(body.rule.id).toBe("r2");
    expect(body.rule.title).toBe("Original 2");
    expect(copyNamedUploadsForRule).toHaveBeenCalledWith({
      document: { x: 1 },
      sourceRuleId: "r1",
      destRuleId: "r2",
      userId: "u1",
    });
    expect(deleteMock).not.toHaveBeenCalled();
  });

  it("saves a name of at most 48 characters", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    getSessionUserMock.mockResolvedValue({ id: "u1", email: "a@b.c" });
    findUniqueMock.mockResolvedValueOnce({
      id: "r1",
      userId: "u1",
      title: "e".repeat(48),
      summary: null,
      document: {},
    });
    createMock.mockResolvedValueOnce({ id: "r2" });
    const res = await POST(
      new NextRequest("https://x.test/api/rules/r1/duplicate"),
      makeContext("r1"),
    );
    expect(res.status).toBe(200);
    expect(createMock.mock.calls[0]?.[0].data.title).toBe(
      `${"e".repeat(46)} 2`,
    );
  });

  it("names the copy after the names the person already has, read under the lock", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    getSessionUserMock.mockResolvedValue({ id: "u1", email: "a@b.c" });
    findUniqueMock.mockResolvedValueOnce({
      id: "r1",
      userId: "u1",
      title: "Original",
      summary: null,
      document: {},
      uneditedCopy: false,
    });
    findManyMock.mockResolvedValueOnce([
      { title: "Original 2" },
      { title: "Original" },
    ]);
    createMock.mockImplementationOnce(async ({ data }) => ({
      id: "r3",
      title: data.title,
    }));
    const res = await POST(
      new NextRequest("https://x.test/api/rules/r1/duplicate"),
      makeContext("r1"),
    );
    expect(((await res.json()) as { rule: { title: string } }).rule.title).toBe(
      "Original 3",
    );
    expect(findManyMock.mock.calls[0][0]).toMatchObject({
      where: { userId: "u1" },
    });
    expect(lockMock.mock.invocationCallOrder[0]).toBeLessThan(
      findManyMock.mock.invocationCallOrder[0],
    );
  });

  // The finished-Rule counts know an older duplicate only by these blank columns.
  it("numbers the copy, leaves out how to suggest changes and keeps the type and place columns blank", async () => {
    const document = { orgType: "mutualAid", communityLocation: "Boulder, CO" };
    isDatabaseConfiguredMock.mockReturnValue(true);
    getSessionUserMock.mockResolvedValue({ id: "u1", email: "a@b.c" });
    findUniqueMock.mockResolvedValueOnce({
      id: "r1",
      userId: "u1",
      title: "Original",
      summary: null,
      ...document,
      document: { ...document, howToSuggestChanges: "Email Maya" },
    });
    findManyMock.mockResolvedValueOnce([
      { title: "Original" },
      { title: "Original 2" },
    ]);
    createMock.mockResolvedValueOnce({ id: "r2" });
    await POST(
      new NextRequest("https://x.test/api/rules/r1/duplicate"),
      makeContext("r1"),
    );
    const { data } = createMock.mock.calls[0][0] as {
      data: Record<string, unknown>;
    };
    expect(data.title).toBe("Original 3");
    expect(data.document).toEqual(document);
    expect(data.uneditedCopy).toBe(true);
    expect(data).not.toHaveProperty("orgType");
    expect(data).not.toHaveProperty("communityLocation");
  });

  it("removes the new rule when copying its uploads fails", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    getSessionUserMock.mockResolvedValue({ id: "u1", email: "a@b.c" });
    findUniqueMock.mockResolvedValueOnce({
      id: "r1",
      userId: "u1",
      title: "Original",
      summary: "S",
      document: { x: 1 },
    });
    createMock.mockResolvedValueOnce({
      id: "r2",
      title: "Original 2",
      summary: "S",
      createdAt: new Date("2026-01-01T00:00:00Z"),
      updatedAt: new Date("2026-01-01T00:00:00Z"),
    });
    vi.mocked(copyNamedUploadsForRule).mockRejectedValueOnce(
      new Error("persist failed"),
    );
    const res = await POST(
      new NextRequest("https://x.test/api/rules/r1/duplicate"),
      makeContext("r1"),
    );
    expect(res.status).toBe(500);
    expect(deleteMock).toHaveBeenCalledWith({ where: { id: "r2" } });
  });
});
