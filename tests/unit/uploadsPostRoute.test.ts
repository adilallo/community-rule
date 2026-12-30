import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const isDatabaseConfiguredMock = vi.fn();
const getSessionUserMock = vi.fn();
const getUploadRootFromEnvMock = vi.fn();

vi.mock("../../lib/server/env", () => ({
  isDatabaseConfigured: () => isDatabaseConfiguredMock(),
}));

vi.mock("../../lib/server/session", () => ({
  getSessionUser: () => getSessionUserMock(),
}));

vi.mock("../../lib/server/uploads/uploadRoot", () => ({
  getUploadRootFromEnv: () => getUploadRootFromEnvMock(),
}));

const rateLimitHitsMock = vi.fn();

vi.mock("../../lib/server/rateLimit", () => ({
  rateLimitHits: (...args: unknown[]) => rateLimitHitsMock(...args),
  guestUploadQuotaAllows: () => true,
  recordGuestUpload: vi.fn(),
}));

const saveMock = vi.hoisted(() => vi.fn());

vi.mock("../../lib/server/uploads/saveCreateFlowUpload", async (original) => {
  const actual =
    await original<
      typeof import("../../lib/server/uploads/saveCreateFlowUpload")
    >();
  saveMock.mockImplementation(actual.saveCreateFlowUpload);
  return { ...actual, saveCreateFlowUpload: saveMock };
});

import { POST } from "../../app/api/uploads/route";
import { ACCOUNT_UPLOAD_BYTES } from "../../lib/server/accountCaps";
import messages from "../../messages/en/index";

function multipartRequest(opts: {
  purpose?: string;
  fileName?: string;
  fileContent?: string;
  contentType?: string;
  shownAccount?: string;
}): NextRequest {
  const boundary = "----VitestBoundary";
  const parts: string[] = [];
  if (opts.purpose) {
    parts.push(
      `--${boundary}\r\nContent-Disposition: form-data; name="purpose"\r\n\r\n${opts.purpose}\r\n`,
    );
  }
  if (opts.fileName && opts.fileContent !== undefined) {
    const contentType = opts.contentType ?? "image/png";
    parts.push(
      `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${opts.fileName}"\r\nContent-Type: ${contentType}\r\n\r\n${opts.fileContent}\r\n`,
    );
  }
  parts.push(`--${boundary}--\r\n`);
  const body = parts.join("");
  return new NextRequest("https://x.test/api/uploads", {
    method: "POST",
    body,
    headers: {
      "content-type": `multipart/form-data; boundary=${boundary}`,
      "content-length": String(Buffer.byteLength(body)),
      ...(opts.shownAccount ? { "X-Shown-Account": opts.shownAccount } : {}),
    },
  });
}

beforeEach(() => {
  isDatabaseConfiguredMock.mockReset();
  getSessionUserMock.mockReset();
  getUploadRootFromEnvMock.mockReset();
  rateLimitHitsMock.mockReset().mockReturnValue({ ok: true });
  isDatabaseConfiguredMock.mockReturnValue(true);
  getUploadRootFromEnvMock.mockReturnValue("/tmp/uploads");
  getSessionUserMock.mockResolvedValue({ id: "u1", email: "a@b.c" });
});

describe("POST /api/uploads", () => {
  it("returns 503 when the database is not configured", async () => {
    isDatabaseConfiguredMock.mockReturnValue(false);
    const res = await POST(
      new NextRequest("https://x.test/api/uploads", { method: "POST" }),
      undefined,
    );
    expect(res.status).toBe(503);
  });

  it("refuses a guest upload before reading a body without content-length", async () => {
    getSessionUserMock.mockResolvedValueOnce(null);
    const res = await POST(
      new NextRequest("https://x.test/api/uploads", { method: "POST" }),
      undefined,
    );
    expect(res.status).toBe(411);
  });

  it.each([
    ["someone logged in", { id: "u1", email: "a@b.c" }],
    ["a guest", null],
  ])(
    "reads a second picture right after the first from %s, and refuses the thirteenth in a minute",
    async (_name, user) => {
      const { rateLimitHits } = await vi.importActual<
        typeof import("../../lib/server/rateLimit")
      >("../../lib/server/rateLimit");
      rateLimitHitsMock.mockImplementation(rateLimitHits);
      getSessionUserMock.mockResolvedValue(user);
      const upload = async () =>
        (
          await POST(
            multipartRequest({
              purpose: "communityAvatar",
              fileName: "photo.png",
              fileContent: "not an image",
            }),
            undefined,
          )
        ).status;

      // 400: past the limit, and refused only for what is in the file.
      for (let sent = 1; sent <= 12; sent += 1) {
        expect(await upload()).toBe(400);
      }
      expect(await upload()).toBe(429);
    },
  );

  it.each([
    ["another account is logged in", { id: "u1", email: "a@b.c" }, 409],
    ["nobody is logged in", null, 401],
  ])(
    "applies only to the account the page shows: %s",
    async (_name, user, status) => {
      getSessionUserMock.mockResolvedValue(user);
      saveMock.mockClear();
      const res = await POST(
        multipartRequest({
          purpose: "communityAvatar",
          fileName: "photo.png",
          fileContent: "not an image",
          shownAccount: "u2",
        }),
        undefined,
      );
      expect(res.status).toBe(status);
      expect(rateLimitHitsMock).not.toHaveBeenCalled();
      expect(saveMock).not.toHaveBeenCalled();
    },
  );

  it("reads the file for the account the page shows", async () => {
    const res = await POST(
      multipartRequest({
        purpose: "communityAvatar",
        fileName: "photo.png",
        fileContent: "not an image",
        shownAccount: "u1",
      }),
      undefined,
    );
    expect(res.status).toBe(400);
    expect(rateLimitHitsMock).toHaveBeenCalled();
  });

  it("returns 401 when a guest uploads an attachment", async () => {
    getSessionUserMock.mockResolvedValueOnce(null);
    const res = await POST(
      multipartRequest({
        purpose: "customMethodAttachment",
        fileName: "notes.pdf",
        fileContent: "hello",
        contentType: "application/pdf",
      }),
      undefined,
    );
    expect(res.status).toBe(401);
  });

  it("lets a guest submit a community logo and then validates it", async () => {
    getSessionUserMock.mockResolvedValueOnce(null);
    const res = await POST(
      multipartRequest({
        purpose: "communityAvatar",
        fileName: "empty.png",
        fileContent: "",
      }),
      undefined,
    );
    expect(res.status).toBe(400);
    const body = (await res.json()) as {
      error: { code: string };
      details?: { reason?: string };
    };
    expect(body.error.code).toBe("validation_error");
    expect(body.details?.reason).toBe("empty");
  });

  it("returns 500 when UPLOAD_ROOT is unset", async () => {
    getUploadRootFromEnvMock.mockReturnValueOnce(null);
    const res = await POST(
      new NextRequest("https://x.test/api/uploads", { method: "POST" }),
      undefined,
    );
    expect(res.status).toBe(500);
    const body = (await res.json()) as { error: { code: string } };
    expect(body.error.code).toBe("server_misconfigured");
  });

  it("returns 400 when purpose is missing", async () => {
    const res = await POST(
      multipartRequest({ fileName: "avatar.png", fileContent: "x" }),
      undefined,
    );
    expect(res.status).toBe(400);
    const body = (await res.json()) as { error: { code: string } };
    expect(body.error.code).toBe("validation_error");
  });

  it("returns 400 for an empty file", async () => {
    const res = await POST(
      multipartRequest({
        purpose: "communityAvatar",
        fileName: "empty.png",
        fileContent: "",
      }),
      undefined,
    );
    expect(res.status).toBe(400);
    const body = (await res.json()) as {
      error: { code: string };
      details?: { reason?: string };
    };
    expect(body.error.code).toBe("validation_error");
    expect(body.details?.reason).toBe("empty");
  });

  it("returns 400 for SVG even when named .png", async () => {
    const res = await POST(
      multipartRequest({
        purpose: "communityAvatar",
        fileName: "photo.png",
        fileContent: '<svg xmlns="http://www.w3.org/2000/svg"></svg>',
        contentType: "image/png",
      }),
      undefined,
    );
    expect(res.status).toBe(400);
    const body = (await res.json()) as {
      details?: { reason?: string };
    };
    expect(body.details?.reason).toBe("svg");
  });

  it("returns 400 for a text file spoofed as PNG", async () => {
    const res = await POST(
      multipartRequest({
        purpose: "communityAvatar",
        fileName: "photo.png",
        fileContent: "not an image",
        contentType: "image/png",
      }),
      undefined,
    );
    expect(res.status).toBe(400);
    const body = (await res.json()) as {
      details?: { reason?: string };
    };
    expect(body.details?.reason).toBe("invalidType");
  });

  it("tells a full account apart by a reason, in the words the page shows", async () => {
    saveMock.mockResolvedValueOnce({ error: "noRoom" });
    const res = await POST(
      multipartRequest({
        purpose: "customMethodAttachment",
        fileName: "photo.png",
        fileContent: "picture",
      }),
      undefined,
    );
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({
      error: {
        code: "conflict",
        message: messages.create.upload.errors.noRoom,
      },
      details: { reason: "noRoom" },
    });
  });

  it("names the limit it keeps to in both messages", () => {
    const limit = `${ACCOUNT_UPLOAD_BYTES / 1024 / 1024} MB`;
    expect(messages.create.upload.errors.noRoom).toContain(limit);
    expect(messages.logoUpload.noRoom).toContain(limit);
  });
});
