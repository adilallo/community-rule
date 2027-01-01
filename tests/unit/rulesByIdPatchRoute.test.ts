import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const isDatabaseConfiguredMock = vi.fn();
const findUniqueMock = vi.fn();
const updateMock = vi.fn();
const getSessionUserMock = vi.fn();
const browserHoldsClaimForHashMock = vi.fn();
const uploadFindUniqueMock = vi.fn();
const uploadFindManyMock = vi.fn();
/** The row once it is locked. The same as at first, unless a test changes it. */
const lockedFindUniqueMock = vi.fn();
let rowAtFirst: unknown;
/** What the route sees inside its transaction. */
const tx = {
  $executeRaw: vi.fn(async () => 1),
  $queryRaw: vi.fn(async () => []),
  publishedRule: {
    findUnique: () => lockedFindUniqueMock(),
    update: (...args: unknown[]) => updateMock(...args),
  },
  upload: {
    findUnique: (...args: unknown[]) => uploadFindUniqueMock(...args),
    findMany: (...args: unknown[]) => uploadFindManyMock(...args),
  },
};

vi.mock("../../lib/server/env", () => ({
  isDatabaseConfigured: () => isDatabaseConfiguredMock(),
  getRuleAdminEmails: () => [],
}));

vi.mock("../../lib/server/db", () => ({
  prisma: {
    $transaction: (work: (_client: typeof tx) => Promise<unknown>) => work(tx),
    publishedRule: {
      findUnique: async (...args: unknown[]) =>
        (rowAtFirst = await findUniqueMock(...args)),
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
  uploadFindUniqueMock.mockReset();
  uploadFindManyMock.mockReset();
  lockedFindUniqueMock.mockReset().mockImplementation(async () => rowAtFirst);
  tx.$executeRaw.mockClear();
  tx.$queryRaw.mockClear();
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

  it.each([
    ["leaves out a logo whose file is gone, and says so", null],
    ["keeps a logo that is there", { id: "file" }],
  ])("%s", async (_name, file) => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    findUniqueMock.mockResolvedValueOnce({ id: "r1", userId: "user-1" });
    uploadFindUniqueMock.mockResolvedValueOnce(file);
    const communityAvatarUrl =
      "/api/uploads/11111111-1111-4111-8111-111111111111";
    const res = await PATCH(
      new NextRequest("https://x.test/api/rules/r1", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ...patchBody,
          document: { ...patchBody.document, communityAvatarUrl },
        }),
      }),
      makeContext("r1"),
    );
    expect(await res.json()).toEqual(
      file ? { ok: true } : { ok: true, logoRemoved: true },
    );
    const document = {
      ...patchBody.document,
      ...(file ? { communityAvatarUrl } : {}),
    };
    expect(updateMock.mock.calls[0][0].data.document).toEqual(document);
    expect(linkUploadsToRule).toHaveBeenCalledWith(
      expect.objectContaining({ document }),
    );
    // Without the lock first, the file can go between the look and the save.
    expect(tx.$executeRaw.mock.invocationCallOrder[0]).toBeLessThan(
      uploadFindUniqueMock.mock.invocationCallOrder[0],
    );
  });

  it.each([
    ["changes nothing when a file in an agreement is gone", []],
    ["saves a Rule whose files are all there", [{ id: "file" }]],
  ])("%s", async (_name, rows) => {
    const id = "22222222-2222-4222-8222-222222222222";
    const assetUrl = `/api/uploads/${id}`;
    isDatabaseConfiguredMock.mockReturnValue(true);
    findUniqueMock.mockResolvedValueOnce({ id: "r1", userId: "user-1" });
    uploadFindManyMock.mockResolvedValueOnce(rows.map(() => ({ id })));
    const res = await PATCH(
      new NextRequest("https://x.test/api/rules/r1", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ...patchBody,
          document: {
            ...patchBody.document,
            methodSelections: {
              membership: [{ id: "own", label: "Own card", sections: {} }],
            },
            customMethodCardFieldBlocksById: {
              own: [{ id: "b1", kind: "upload", blockTitle: "Form", assetUrl }],
            },
          },
        }),
      }),
      makeContext("r1"),
    );
    if (rows.length > 0) {
      expect(res.status).toBe(200);
      expect(updateMock).toHaveBeenCalledTimes(1);
      return;
    }
    expect(res.status).toBe(422);
    expect(await res.json()).toMatchObject({
      error: { code: "file_missing" },
      details: { missingFiles: [assetUrl] },
    });
    expect(updateMock).not.toHaveBeenCalled();
    expect(linkUploadsToRule).not.toHaveBeenCalled();
    // Without the lock first, the file can go between the look and the save.
    expect(tx.$executeRaw.mock.invocationCallOrder[0]).toBeLessThan(
      uploadFindManyMock.mock.invocationCallOrder[0],
    );
  });

  it("decides from the row as it is once locked, not as it was at first", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    const rule = { id: "r1", userId: "user-1", summary: null };
    const document = { sections: [], coreValues: [{ label: "Care" }] };
    findUniqueMock.mockResolvedValueOnce({ ...rule, document });
    lockedFindUniqueMock.mockResolvedValueOnce({
      ...rule,
      document: { ...document, orgType: "mutualAid" },
      orgType: "mutualAid",
      uneditedCopy: true,
      agreementRecordedAt: new Date("2027-04-25T00:00:00.000Z"),
      agreementChanged: false,
    });
    const res = await PATCH(
      new NextRequest("https://x.test/api/rules/r1", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(patchBody),
      }),
      makeContext("r1"),
    );
    expect(await res.json()).toEqual({ ok: true, agreementChanged: true });
    expect(updateMock.mock.calls[0][0].data).toMatchObject({
      orgType: "mutualAid",
      uneditedCopy: false,
      agreementChanged: true,
    });
    const order = [
      tx.$executeRaw,
      tx.$queryRaw,
      lockedFindUniqueMock,
      updateMock,
    ].map((mock) => mock.mock.invocationCallOrder[0]);
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });

  it("saves nothing once the Rule is being deleted", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    const rule = { id: "r1", userId: "user-1", document: {} };
    findUniqueMock.mockResolvedValueOnce(rule);
    lockedFindUniqueMock.mockResolvedValueOnce({
      ...rule,
      userId: null,
      deletingSince: new Date(),
    });
    const res = await PATCH(
      new NextRequest("https://x.test/api/rules/r1", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(patchBody),
      }),
      makeContext("r1"),
    );
    expect(res.status).toBe(404);
    expect(updateMock).not.toHaveBeenCalled();
    expect(linkUploadsToRule).not.toHaveBeenCalled();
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

  describe("a copy its owner has not edited yet", () => {
    const document = {
      sections: [],
      coreValues: [],
      orgType: "mutualAid",
      communityLocation: "Boulder, CO",
    };

    async function save(
      stored: Record<string, unknown>,
      body: Record<string, unknown>,
    ) {
      isDatabaseConfiguredMock.mockReturnValue(true);
      findUniqueMock.mockResolvedValueOnce({
        id: "r1",
        userId: "user-1",
        summary: null,
        document,
        orgType: "mutualAid",
        communityLocation: "Boulder, CO",
        uneditedCopy: true,
        ...stored,
      });
      updateMock.mockResolvedValueOnce({});
      const res = await PATCH(
        new NextRequest("https://x.test/api/rules/r1", {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ title: "T", summary: null, ...body }),
        }),
        makeContext("r1"),
      );
      expect(await res.json()).toEqual({ ok: true });
      return updateMock.mock.calls[0][0].data as Record<string, unknown>;
    }

    it("loses the mark and keeps its type and place on the first edit", async () => {
      const data = await save(
        {},
        { document: { sections: [], coreValues: [{ label: "Care" }] } },
      );
      expect(data).toMatchObject({
        uneditedCopy: false,
        orgType: "mutualAid",
        communityLocation: "Boulder, CO",
        document: {
          coreValues: [{ label: "Care" }],
          orgType: "mutualAid",
          communityLocation: "Boulder, CO",
        },
      });
    });

    it("keeps the mark when only the title changed", async () => {
      expect(await save({}, { title: "New name", document })).toHaveProperty(
        "uneditedCopy",
        true,
      );
    });

    it("never gets the mark back", async () => {
      expect(
        await save({ uneditedCopy: false }, { document }),
      ).not.toHaveProperty("uneditedCopy");
    });

    describe("made with Duplicate before copies were marked", () => {
      const older = {
        uneditedCopy: false,
        orgType: null,
        communityLocation: null,
      };

      it.each(["T", "New name"])(
        "gets the mark with its type and place when saved as %s",
        async (title) => {
          expect(await save(older, { title, document })).toMatchObject({
            uneditedCopy: true,
            orgType: "mutualAid",
            communityLocation: "Boulder, CO",
          });
        },
      );

      it("stays unmarked when its text changed", async () => {
        const edited = { sections: [], coreValues: [{ label: "Care" }] };
        expect(await save(older, { document: edited })).toMatchObject({
          uneditedCopy: false,
          orgType: "mutualAid",
          communityLocation: "Boulder, CO",
        });
      });

      it("is not mistaken for a group's own Rule without type and place", async () => {
        const plain = { sections: [], coreValues: [] };
        expect(
          await save({ ...older, document: plain }, { document: plain }),
        ).not.toHaveProperty("uneditedCopy");
      });
    });
  });

  describe("a Rule with a recorded agreement", () => {
    const document = { sections: [], coreValues: [{ label: "Care" }] };

    async function save(
      stored: Record<string, unknown>,
      body: Record<string, unknown>,
    ) {
      isDatabaseConfiguredMock.mockReturnValue(true);
      findUniqueMock.mockResolvedValueOnce({
        id: "r1",
        userId: "user-1",
        summary: null,
        document,
        agreementRecordedAt: new Date("2027-04-25T00:00:00.000Z"),
        agreementChanged: false,
        ...stored,
      });
      updateMock.mockResolvedValueOnce({});
      const res = await PATCH(
        new NextRequest("https://x.test/api/rules/r1", {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            title: "T",
            summary: null,
            document,
            ...body,
          }),
        }),
        makeContext("r1"),
      );
      const { agreementChanged } = (await res.json()) as {
        agreementChanged?: true;
      };
      const { data } = updateMock.mock.calls[0][0] as {
        data: Record<string, unknown>;
      };
      return [agreementChanged, data.agreementChanged];
    }

    const edited = { document: { sections: [], coreValues: [] } };

    it("is marked as changed when its words change", async () => {
      expect(await save({}, edited)).toEqual([true, true]);
    });

    it("stays agreed when nothing changed", async () => {
      expect(await save({}, {})).toEqual([undefined, undefined]);
    });

    it("stays marked when it is saved again unchanged", async () => {
      expect(await save({ agreementChanged: true }, {})).toEqual([true, true]);
    });

    it("stays not yet agreed without one", async () => {
      expect(await save({ agreementRecordedAt: null }, edited)).toEqual([
        undefined,
        undefined,
      ]);
    });
  });

  it("takes a new type and place over the stored ones", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    findUniqueMock.mockResolvedValueOnce({
      id: "r1",
      userId: "user-1",
      document: { orgType: "mutualAid", communityLocation: "Boulder, CO" },
    });
    updateMock.mockResolvedValueOnce({});
    const document = { orgType: "dao", communityLocation: "Portland, ME" };
    await PATCH(
      new NextRequest("https://x.test/api/rules/r1", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ title: "T", summary: null, document }),
      }),
      makeContext("r1"),
    );
    expect(updateMock.mock.calls[0][0].data).toMatchObject({
      ...document,
      document,
    });
  });
});
