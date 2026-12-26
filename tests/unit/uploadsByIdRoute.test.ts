import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const getUploadRootFromEnvMock = vi.fn();
const isDatabaseConfiguredMock = vi.fn();
const findUniqueMock = vi.fn();
const getSessionUserMock = vi.fn();
const getReadablePublishedRuleMock = vi.fn();
const browserHoldsUploadGrantMock = vi.fn();
const inviteSessionMayReadFileMock = vi.fn();
let uploadRoot: string | null = null;

vi.mock("../../lib/server/uploads/uploadRoot", () => ({
  getUploadRootFromEnv: () => getUploadRootFromEnvMock(),
}));

vi.mock("../../lib/server/env", () => ({
  isDatabaseConfigured: () => isDatabaseConfiguredMock(),
}));

vi.mock("../../lib/server/db", () => ({
  prisma: {
    upload: {
      findUnique: (...args: unknown[]) => findUniqueMock(...args),
    },
  },
}));

vi.mock("../../lib/server/session", () => ({
  getSessionUser: () => getSessionUserMock(),
  getRuleReader: async () => ({
    user: await getSessionUserMock(),
    isInviteSession: false,
  }),
  inviteSessionMayReadFile: (...args: unknown[]) =>
    inviteSessionMayReadFileMock(...args),
}));

vi.mock("../../lib/server/publishedRules", () => ({
  getReadablePublishedRule: (...args: unknown[]) =>
    getReadablePublishedRuleMock(...args),
}));

vi.mock("../../lib/server/uploads/uploadGrantCookie", () => ({
  browserHoldsUploadGrant: (...args: unknown[]) =>
    browserHoldsUploadGrantMock(...args),
}));

import { GET } from "../../app/api/uploads/[id]/route";
import { RULE_VISIBILITY } from "../../lib/ruleVisibility";

const FEATURED_ID = "550e8400-e29b-41d4-a716-446655440000";
const PRIVATE_ID = "550e8400-e29b-41d4-a716-446655440001";

const documentWith = (id: string) => ({
  communityAvatarUrl: `/api/uploads/${id}`,
});

beforeEach(async () => {
  uploadRoot = await mkdtemp(path.join(tmpdir(), "cr-upload-test-"));
  getUploadRootFromEnvMock.mockReset();
  getUploadRootFromEnvMock.mockImplementation(() => uploadRoot);
  isDatabaseConfiguredMock.mockReset();
  isDatabaseConfiguredMock.mockReturnValue(true);
  findUniqueMock.mockReset();
  getSessionUserMock.mockReset();
  getSessionUserMock.mockResolvedValue(null);
  getReadablePublishedRuleMock.mockReset();
  browserHoldsUploadGrantMock.mockReset();
  browserHoldsUploadGrantMock.mockResolvedValue(false);
  inviteSessionMayReadFileMock.mockReset();
  inviteSessionMayReadFileMock.mockResolvedValue(false);
});

afterEach(() => {
  uploadRoot = null;
});

describe("GET /api/uploads/[id]", () => {
  it("returns 500 when UPLOAD_ROOT is unset", async () => {
    getUploadRootFromEnvMock.mockReturnValueOnce(null);
    const res = await GET(
      new NextRequest("https://x.test/api/uploads/upload-1"),
      { params: Promise.resolve({ id: "upload-1" }) },
    );
    expect(res.status).toBe(500);
  });

  it("returns 404 when the upload is not found", async () => {
    findUniqueMock.mockResolvedValueOnce(null);
    const res = await GET(
      new NextRequest(
        "https://x.test/api/uploads/550e8400-e29b-41d4-a716-446655440000",
      ),
      {
        params: Promise.resolve({
          id: "550e8400-e29b-41d4-a716-446655440000",
        }),
      },
    );
    expect(res.status).toBe(404);
  });

  it("returns featured file bytes with a short public cache", async () => {
    await writeFile(path.join(uploadRoot!, `${FEATURED_ID}.png`), "png-bytes");
    findUniqueMock.mockResolvedValueOnce({
      id: FEATURED_ID,
      userId: null,
      draftId: null,
      ruleId: "rule-1",
      rule: {
        visibility: RULE_VISIBILITY.public_and_featured,
        document: documentWith(FEATURED_ID),
      },
      draft: null,
    });
    getReadablePublishedRuleMock.mockResolvedValueOnce({
      visibility: RULE_VISIBILITY.public_and_featured,
      rule: { isListed: true },
    });
    const res = await GET(
      new NextRequest(`https://x.test/api/uploads/${FEATURED_ID}`),
      { params: Promise.resolve({ id: FEATURED_ID }) },
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("image/png");
    expect(res.headers.get("Cache-Control")).toBe("public, max-age=3600");
    expect(await res.text()).toBe("png-bytes");
  });

  it("returns 404 for a private file the viewer cannot read", async () => {
    findUniqueMock.mockResolvedValueOnce({
      id: PRIVATE_ID,
      userId: null,
      draftId: null,
      ruleId: "rule-private",
      rule: {
        visibility: RULE_VISIBILITY.private,
        document: documentWith(PRIVATE_ID),
      },
      draft: null,
    });
    getReadablePublishedRuleMock.mockResolvedValueOnce(null);
    const res = await GET(
      new NextRequest(`https://x.test/api/uploads/${PRIVATE_ID}`),
      { params: Promise.resolve({ id: PRIVATE_ID }) },
    );
    expect(res.status).toBe(404);
    expect(res.headers.get("Cache-Control")).toBeNull();
  });

  it("serves a shared-by-link file to an anonymous viewer without a public cache", async () => {
    await writeFile(path.join(uploadRoot!, `${PRIVATE_ID}.png`), "shared");
    findUniqueMock.mockResolvedValueOnce({
      id: PRIVATE_ID,
      userId: null,
      draftId: null,
      ruleId: "rule-shared",
      rule: {
        visibility: RULE_VISIBILITY.shared_by_link,
        document: documentWith(PRIVATE_ID),
      },
      draft: null,
    });
    getReadablePublishedRuleMock.mockResolvedValueOnce({
      visibility: RULE_VISIBILITY.shared_by_link,
      rule: { isListed: false },
    });
    const res = await GET(
      new NextRequest(`https://x.test/api/uploads/${PRIVATE_ID}`),
      { params: Promise.resolve({ id: PRIVATE_ID }) },
    );
    expect(res.status).toBe(200);
    expect(getReadablePublishedRuleMock).toHaveBeenCalledWith(
      expect.objectContaining({
        idOrSlug: "rule-shared",
        viaShareSlug: true,
        lookup: "id",
      }),
    );
    expect(res.headers.get("Cache-Control")).toBe("private, no-store");
  });

  it("serves a private file to a permitted reader without a public cache", async () => {
    await writeFile(path.join(uploadRoot!, `${PRIVATE_ID}.png`), "private");
    findUniqueMock.mockResolvedValueOnce({
      id: PRIVATE_ID,
      userId: "user-1",
      draftId: null,
      ruleId: "rule-private",
      rule: {
        visibility: RULE_VISIBILITY.private,
        document: documentWith(PRIVATE_ID),
      },
      draft: null,
    });
    getReadablePublishedRuleMock.mockResolvedValueOnce({
      visibility: RULE_VISIBILITY.private,
      rule: { isListed: false },
    });
    const res = await GET(
      new NextRequest(`https://x.test/api/uploads/${PRIVATE_ID}`),
      { params: Promise.resolve({ id: PRIVATE_ID }) },
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("private, no-store");
    expect(await res.text()).toBe("private");
  });

  describe("a file that is linked to a Rule", () => {
    const FILE_ID = "550e8400-e29b-41d4-a716-446655440002";
    const sections = {
      customMethodCardFieldBlocksById: {
        rest: [{ kind: "upload", assetUrl: `/api/uploads/${FILE_ID}` }],
      },
    };
    const inTheRule: Array<[string, unknown]> = [
      ["the logo", documentWith(FILE_ID)],
      [
        "in a section of one of its values",
        { ...sections, coreValues: [{ chipId: "rest", label: "Rest" }] },
      ],
    ];
    const notInTheRule: Array<[string, unknown]> = [
      ["in a section of a value it does not hold", sections],
      ["an earlier logo", documentWith(FEATURED_ID)],
    ];

    async function open(
      document: unknown,
      reader: { isOwner?: boolean } | null,
      visibility: string = RULE_VISIBILITY.public_and_featured,
    ) {
      await writeFile(path.join(uploadRoot!, `${FILE_ID}.png`), "plan");
      findUniqueMock.mockResolvedValueOnce({
        id: FILE_ID,
        userId: "user-1",
        draftId: null,
        ruleId: "rule-1",
        rule: { visibility, document },
        draft: null,
      });
      getReadablePublishedRuleMock.mockResolvedValueOnce(
        reader && { visibility, viewerIsOwner: reader.isOwner ?? false },
      );
      const res = await GET(
        new NextRequest(`https://x.test/api/uploads/${FILE_ID}`),
        { params: Promise.resolve({ id: FILE_ID }) },
      );
      return [res.status, res.headers.get("Cache-Control")];
    }

    it.each(inTheRule)("opens for a reader when it is %s", async (_, doc) => {
      expect(await open(doc, {})).toEqual([200, "public, max-age=3600"]);
    });

    it.each(notInTheRule)(
      "opens for the owner alone when it is %s, and is not cached",
      async (_, doc) => {
        expect(await open(doc, {})).toEqual([404, null]);
        expect(await open(doc, { isOwner: true })).toEqual([
          200,
          "private, no-store",
        ]);
      },
    );

    it("opens with an invitation's copy only when the copy shows it", async () => {
      inviteSessionMayReadFileMock.mockResolvedValue(true);
      const visibility = RULE_VISIBILITY.private;
      expect(await open(inTheRule[1][1], null, visibility)).toEqual([
        200,
        "private, no-store",
      ]);
      expect(await open(sections, null, visibility)).toEqual([404, null]);
    });
  });
});
