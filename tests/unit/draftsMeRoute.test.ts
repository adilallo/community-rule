import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const isDatabaseConfiguredMock = vi.fn();
const getSessionUserMock = vi.fn();
const findUniqueMock = vi.fn();
const upsertMock = vi.fn();
const linkUploadsToDraftMock = vi.fn();
const findRulesMock = vi.fn();
const deleteRuleDraftForUserMock = vi.fn();

vi.mock("../../lib/server/env", () => ({
  isDatabaseConfigured: () => isDatabaseConfiguredMock(),
}));

vi.mock("../../lib/server/db", () => {
  const client = {
    $executeRaw: async () => 0,
    $queryRaw: async () => [],
    ruleDraft: {
      findUnique: (...args: unknown[]) => findUniqueMock(...args),
      upsert: (...args: unknown[]) => upsertMock(...args),
    },
    publishedRule: {
      findMany: (...args: unknown[]) => findRulesMock(...args),
    },
  };
  return {
    prisma: {
      ...client,
      $transaction: (run: (_tx: typeof client) => Promise<unknown>) =>
        run(client),
    },
  };
});

vi.mock("../../lib/server/ruleDrafts", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../lib/server/ruleDrafts")>()),
  deleteRuleDraftForUser: (...args: unknown[]) =>
    deleteRuleDraftForUserMock(...args),
}));

vi.mock("../../lib/server/session", () => ({
  getSessionUser: () => getSessionUserMock(),
}));

vi.mock("../../lib/server/uploads/linkUploads", () => ({
  linkUploadsToDraft: (...args: unknown[]) => linkUploadsToDraftMock(...args),
}));

import { DELETE, GET, PUT } from "../../app/api/drafts/me/route";
import { answersVersion } from "../../lib/create/finishedAnswers";
import { buildPublishPayload } from "../../lib/create/buildPublishPayload";

beforeEach(() => {
  isDatabaseConfiguredMock.mockReset();
  getSessionUserMock.mockReset();
  findUniqueMock.mockReset();
  upsertMock.mockReset();
  linkUploadsToDraftMock.mockReset();
  linkUploadsToDraftMock.mockResolvedValue(undefined);
  findRulesMock.mockReset();
  findRulesMock.mockResolvedValue([]);
  deleteRuleDraftForUserMock.mockReset();
  deleteRuleDraftForUserMock.mockResolvedValue(undefined);
});

describe("GET /api/drafts/me", () => {
  it("returns 503 with the canonical shape when the database is not configured", async () => {
    isDatabaseConfiguredMock.mockReturnValue(false);
    const res = await GET(
      new NextRequest("https://x.test/api/drafts/me"),
      undefined,
    );
    expect(res.status).toBe(503);
    const body = (await res.json()) as {
      error: { code: string; message: string };
    };
    expect(body.error.code).toBe("db_unavailable");
    expect(res.headers.get("x-request-id")).toBeTruthy();
  });

  it("returns 401 unauthorized with the canonical shape when no session user", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    getSessionUserMock.mockResolvedValueOnce(null);
    const res = await GET(
      new NextRequest("https://x.test/api/drafts/me"),
      undefined,
    );
    expect(res.status).toBe(401);
    const body = (await res.json()) as {
      error: { code: string; message: string };
    };
    expect(body.error).toEqual({
      code: "unauthorized",
      message: "Unauthorized",
    });
    expect(res.headers.get("x-request-id")).toBeTruthy();
    expect(findUniqueMock).not.toHaveBeenCalled();
  });

  it("forwards an incoming x-request-id on the response", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    getSessionUserMock.mockResolvedValueOnce(null);
    const res = await GET(
      new NextRequest("https://x.test/api/drafts/me", {
        headers: { "x-request-id": "req_drafts-1" },
      }),
      undefined,
    );
    expect(res.headers.get("x-request-id")).toBe("req_drafts-1");
  });

  it("returns the draft when present", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    getSessionUserMock.mockResolvedValueOnce({
      id: "u1",
      email: "x@y.test",
    });
    findUniqueMock.mockResolvedValueOnce({
      payload: { foo: 1 },
      updatedAt: new Date("2026-01-01T00:00:00Z"),
    });
    const res = await GET(
      new NextRequest("https://x.test/api/drafts/me"),
      undefined,
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      draft: { payload: { foo: number } } | null;
    };
    expect(body.draft?.payload).toEqual({ foo: 1 });
  });
});

describe("PUT /api/drafts/me", () => {
  it("rejects an empty remnant that would overwrite a fuller saved draft", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    getSessionUserMock.mockResolvedValueOnce({
      id: "u1",
      email: "x@y.test",
    });
    findUniqueMock.mockResolvedValueOnce({
      payload: {
        title: "Garden coop",
        selectedCoreValueIds: ["solidarity"],
        selectedCommunicationMethodIds: ["signal"],
      },
      updatedAt: new Date("2026-01-01T00:00:00Z"),
    });

    const res = await PUT(
      new NextRequest("https://x.test/api/drafts/me", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          payload: {
            currentStep: "final-review",
            previewSurfaceColor: "hsl(12, 50%, 80%)",
          },
        }),
      }),
      undefined,
    );

    expect(res.status).toBe(409);
    const body = (await res.json()) as {
      error: { code: string; message: string };
    };
    expect(body.error.code).toBe("conflict");
    expect(upsertMock).not.toHaveBeenCalled();
  });

  it("saves a draft that still has progress", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    getSessionUserMock.mockResolvedValueOnce({
      id: "u1",
      email: "x@y.test",
    });
    findUniqueMock.mockResolvedValueOnce({
      payload: { title: "Garden" },
      updatedAt: new Date("2026-01-01T00:00:00Z"),
    });
    upsertMock.mockResolvedValueOnce({
      id: "draft-1",
      payload: { title: "Garden coop" },
      updatedAt: new Date("2026-01-02T00:00:00Z"),
    });

    const res = await PUT(
      new NextRequest("https://x.test/api/drafts/me", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          payload: {
            title: "Garden coop",
            selectedCoreValueIds: ["solidarity"],
            serverDraftRevision: "2026-01-01T00:00:00.000Z",
            startCounted: true,
          },
        }),
      }),
      undefined,
    );

    expect(res.status).toBe(200);
    expect(upsertMock.mock.calls[0][0]).toMatchObject({
      create: { payload: { title: "Garden coop", startCounted: true } },
      update: { payload: { title: "Garden coop", startCounted: true } },
    });
  });

  it("refuses a save that would replace another draft, and says which one", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    getSessionUserMock.mockResolvedValue({ id: "u1", email: "x@y.test" });
    const updatedAt = new Date("2026-01-01T00:00:00Z");
    findUniqueMock.mockResolvedValue({
      payload: { title: "Mill Lane", communitySaveEmail: "x@y.test" },
      updatedAt,
    });
    upsertMock.mockResolvedValue({ id: "draft-1", payload: {}, updatedAt });
    const save = (payload: unknown) =>
      PUT(
        new NextRequest("https://x.test/api/drafts/me", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ payload }),
        }),
        undefined,
      );

    for (const revision of [undefined, "2025-12-31T00:00:00.000Z"]) {
      const res = await save({
        title: "Oak Street",
        serverDraftRevision: revision,
      });
      expect(res.status).toBe(409);
      expect(await res.json()).toMatchObject({
        error: { code: "conflict" },
        details: { anotherDraft: updatedAt.toISOString() },
      });
    }
    expect(upsertMock).not.toHaveBeenCalled();
    expect(linkUploadsToDraftMock).not.toHaveBeenCalled();

    // The same answers, wherever they were written.
    const same = await save({ title: "Mill Lane", currentStep: "review" });
    expect(same.status).toBe(200);
    const named = await save({
      title: "Oak Street",
      serverDraftRevision: updatedAt.toISOString(),
    });
    expect(named.status).toBe(200);
    expect(upsertMock).toHaveBeenCalledTimes(2);
  });

  it("refuses a draft with 301 people to invite, and says why", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    getSessionUserMock.mockResolvedValue({ id: "u1", email: "x@y.test" });
    upsertMock.mockResolvedValue({
      id: "draft-1",
      payload: {},
      updatedAt: new Date("2026-01-02T00:00:00Z"),
    });
    const people = Array.from({ length: 300 }, (_, i) => `p${i}@example.org`);
    const save = (stakeholderEmails: string[]) =>
      PUT(
        new NextRequest("https://x.test/api/drafts/me", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            payload: { title: "Garden coop", stakeholderEmails },
          }),
        }),
        undefined,
      );

    const refused = await save([...people, "one-more@example.org"]);
    expect(refused.status).toBe(400);
    expect((await refused.json()).error.message).toBe(
      "You can invite up to 300 people to a Rule. Ask an organizer if your community needs more.",
    );
    expect(upsertMock).not.toHaveBeenCalled();

    const saved = await save(["x@y.test", "<dev@example.org>", ...people]);
    expect(saved.status).toBe(200);
  });

  it("does not store answers that Finish already made a Rule of", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    getSessionUserMock.mockResolvedValue({ id: "u1", email: "x@y.test" });
    findUniqueMock.mockResolvedValue(null);
    upsertMock.mockResolvedValue({
      id: "draft-1",
      payload: {},
      updatedAt: new Date("2026-01-02T00:00:00Z"),
    });
    const answers = { title: "Garden coop", communityContext: "We grow food." };
    const built = buildPublishPayload(answers);
    if (built.ok === false) throw new Error(built.error);
    findRulesMock.mockResolvedValue([
      { id: "rule-1", summary: built.summary ?? null, document: built.document },
    ]);
    const save = (payload: unknown) =>
      PUT(
        new NextRequest("https://x.test/api/drafts/me", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ payload }),
        }),
        undefined,
      );

    const finished = { ...answers, lastFinish: answersVersion(answers) };
    expect(await (await save(finished)).json()).toEqual({
      draft: null,
      alreadyFinished: true,
    });
    expect(upsertMock).not.toHaveBeenCalled();
    expect(linkUploadsToDraftMock).not.toHaveBeenCalled();

    // Changed since Finish, not finished yet, or an edit of the Rule itself.
    await save({ ...finished, communityContext: "We grow flowers." });
    await save(answers);
    await save({ ...finished, editingPublishedRuleId: "rule-1" });
    expect(upsertMock).toHaveBeenCalledTimes(3);
  });
});

describe("DELETE /api/drafts/me", () => {
  const remove = (query: string) =>
    DELETE(
      new NextRequest(`https://x.test/api/drafts/me${query}`, {
        method: "DELETE",
      }),
      undefined,
    );

  beforeEach(() => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    getSessionUserMock.mockResolvedValue({ id: "u1", email: "x@y.test" });
  });

  it("deletes whatever is there without a revision", async () => {
    expect((await remove("")).status).toBe(200);
    expect(deleteRuleDraftForUserMock).toHaveBeenCalledWith("u1", undefined);
  });

  it("deletes only the revision it was given", async () => {
    const at = "2026-01-02T00:00:00.000Z";
    expect((await remove(`?revision=${encodeURIComponent(at)}`)).status).toBe(
      200,
    );
    expect(deleteRuleDraftForUserMock).toHaveBeenCalledWith("u1", {
      revision: new Date(at),
    });
  });

  it("refuses a revision it cannot read instead of deleting everything", async () => {
    expect((await remove("?revision=yesterday")).status).toBe(400);
    expect((await remove("?revision=")).status).toBe(400);
    expect(deleteRuleDraftForUserMock).not.toHaveBeenCalled();
  });
});

describe("a request that names the account its page shows", () => {
  const at = "2026-01-02T00:00:00.000Z";
  const sent = (method: string, shownAccount: string, body?: string) =>
    new NextRequest("https://x.test/api/drafts/me", {
      method,
      headers: {
        "Content-Type": "application/json",
        "X-Shown-Account": shownAccount,
      },
      body,
    });
  const saved = JSON.stringify({ payload: { title: "Oak Court" } });

  beforeEach(() => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    getSessionUserMock.mockResolvedValue({ id: "u1", email: "x@y.test" });
    findUniqueMock.mockResolvedValue(null);
    upsertMock.mockResolvedValue({ payload: {}, updatedAt: new Date(at) });
  });

  it("applies only to the account the page shows", async () => {
    const answers = [
      await GET(sent("GET", "u2"), undefined),
      // Refused before the body is read, so an unreadable one gives no 400.
      await PUT(sent("PUT", "u2", "{"), undefined),
      await DELETE(sent("DELETE", "u2"), undefined),
    ];
    for (const res of answers) {
      expect(res.status).toBe(409);
      expect((await res.json()).error.code).toBe("other_account");
    }
    expect(findUniqueMock).not.toHaveBeenCalled();
    expect(upsertMock).not.toHaveBeenCalled();
    expect(deleteRuleDraftForUserMock).not.toHaveBeenCalled();
  });

  it("goes through for the account that is logged in", async () => {
    expect((await GET(sent("GET", "u1"), undefined)).status).toBe(200);
    expect((await PUT(sent("PUT", "u1", saved), undefined)).status).toBe(200);
    expect((await DELETE(sent("DELETE", "u1"), undefined)).status).toBe(200);
    expect(upsertMock).toHaveBeenCalledTimes(1);
    expect(deleteRuleDraftForUserMock).toHaveBeenCalledTimes(1);
  });
});
