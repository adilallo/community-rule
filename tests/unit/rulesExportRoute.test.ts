import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ruleExportToken } from "../../lib/server/ruleExportToken";

const isDatabaseConfiguredMock = vi.fn();
const getSessionPepperMock = vi.fn();
const findUniqueMock = vi.fn();
const getSessionUserMock = vi.fn();
const isRuleAdminMock = vi.fn();
const logAdminRuleReadMock = vi.fn();
const makePdfMock = vi.hoisted(() => vi.fn());
const takeLockMock = vi.hoisted(() => vi.fn());

vi.mock("../../lib/server/env", () => ({
  isDatabaseConfigured: () => isDatabaseConfiguredMock(),
  getSessionPepper: () => getSessionPepperMock(),
}));

vi.mock("../../lib/server/db", () => ({
  prisma: {
    publishedRule: {
      findUnique: (...args: unknown[]) => findUniqueMock(...args),
    },
    $transaction: (run: (_tx: object) => unknown) =>
      run({ $executeRaw: takeLockMock }),
  },
}));

vi.mock("../../lib/server/session", () => ({
  getSessionUser: () => getSessionUserMock(),
}));

vi.mock("../../lib/server/ruleAdmins", () => ({
  isRuleAdmin: (...args: unknown[]) => isRuleAdminMock(...args),
}));

vi.mock("../../lib/server/adminRuleReadLog", () => ({
  logAdminRuleRead: (...args: unknown[]) => logAdminRuleReadMock(...args),
}));

vi.mock("../../lib/server/rulePdfProcess", () => ({
  makeRulePdfInOwnProcess: makePdfMock,
}));

import { makeRuleCopy } from "../../lib/server/ruleCopyPdf";
import { onePdfAtATime } from "../../lib/server/onePdfAtATime";
import { freePdfLock } from "../utils/pdfLock";
import { GET } from "../../app/api/rules/[id]/export/[format]/route";

const PEPPER = "test-pepper-16chars";

function makeContext(id: string, format: string) {
  return { params: Promise.resolve({ id, format }) };
}

function row() {
  return {
    id: "rule-1",
    title: "Garden Norms",
    summary: "We share tools.",
    document: {
      sections: [
        {
          categoryName: "Values",
          entries: [{ title: "Solidarity", body: "Be kind." }],
        },
      ],
    },
    createdAt: new Date("2026-11-08T00:00:00.000Z"),
    userId: "user-1",
    claimTokenHash: null,
    visibility: "private",
    stakeholders: [],
    exportTokenVersion: 0,
  };
}

beforeEach(() => {
  isDatabaseConfiguredMock.mockReset();
  getSessionPepperMock.mockReset();
  findUniqueMock.mockReset();
  getSessionUserMock.mockReset();
  isRuleAdminMock.mockReset();
  logAdminRuleReadMock.mockReset();
  makePdfMock.mockReset().mockResolvedValue(new Uint8Array([1]));
  takeLockMock.mockReset().mockResolvedValue(1);
  isDatabaseConfiguredMock.mockReturnValue(true);
  getSessionPepperMock.mockReturnValue(PEPPER);
  getSessionUserMock.mockResolvedValue(null);
  isRuleAdminMock.mockReturnValue(false);
  findUniqueMock.mockResolvedValue(row());
});

describe("GET /api/rules/[id]/export/[format]", () => {
  it("returns 404 for an unknown format", async () => {
    const res = await GET(
      new NextRequest("https://x.test/api/rules/rule-1/export/csv"),
      makeContext("rule-1", "csv"),
    );
    expect(res.status).toBe(404);
  });

  it("returns 401 without a token or session", async () => {
    const res = await GET(
      new NextRequest("https://x.test/api/rules/rule-1/export/pdf"),
      makeContext("rule-1", "pdf"),
    );
    expect(res.status).toBe(401);
  });

  it("returns a PDF attachment when the export token matches", async () => {
    const token = ruleExportToken("rule-1", PEPPER, 0);
    const res = await GET(
      new NextRequest(`https://x.test/api/rules/rule-1/export/pdf?t=${token}`),
      makeContext("rule-1", "pdf"),
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/pdf");
    expect(res.headers.get("content-disposition")).toContain(
      "Garden Norms Rule.pdf",
    );
    expect(new Uint8Array(await res.arrayBuffer())).toEqual(
      new Uint8Array([1]),
    );
  });

  it("returns RULE.md for the owner without a token", async () => {
    getSessionUserMock.mockResolvedValue({
      id: "user-1",
      email: "owner@example.com",
    });
    const res = await GET(
      new NextRequest("https://x.test/api/rules/rule-1/export/md"),
      makeContext("rule-1", "md"),
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/markdown");
    const text = await res.text();
    expect(text).toContain("# Garden Norms");
    expect(text).not.toContain("## Shared terms");
  });

  it("leaves how to suggest changes out of a download", async () => {
    getSessionUserMock.mockResolvedValue({
      id: "user-1",
      email: "owner@example.com",
    });
    const download = async () => {
      const res = await GET(
        new NextRequest("https://x.test/api/rules/rule-1/export/md"),
        makeContext("rule-1", "md"),
      );
      return res.text();
    };
    const without = await download();
    findUniqueMock.mockResolvedValue({
      ...row(),
      document: { ...row().document, howToSuggestChanges: "Email Maya" },
    });
    expect(await download()).toBe(without);
  });

  it("rejects a mailed token after the share link is turned off", async () => {
    const token = ruleExportToken("rule-1", PEPPER, 0);
    findUniqueMock.mockResolvedValueOnce({
      ...row(),
      exportTokenVersion: 1,
    });
    const res = await GET(
      new NextRequest(`https://x.test/api/rules/rule-1/export/pdf?t=${token}`),
      makeContext("rule-1", "pdf"),
    );
    expect(res.status).toBe(401);
  });
});

describe("a PDF download that waits for another PDF", () => {
  const owner = { id: "user-1", email: "owner@example.com" };
  const token = ruleExportToken("rule-1", PEPPER, 0);

  const download = (format = "pdf", query = "", signal?: AbortSignal) =>
    GET(
      new NextRequest(
        `https://x.test/api/rules/rule-1/export/${format}${query}`,
        { signal },
      ),
      makeContext("rule-1", format),
    );

  /** Another PDF is in the making until `finish`. */
  function anotherPdf() {
    let finish = () => {};
    const made = onePdfAtATime(
      freePdfLock(),
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
    return {
      finish: async () => {
        finish();
        await made;
      },
    };
  }

  /** The first look has let the request through, and it now waits. */
  async function waits() {
    await vi.waitFor(() => expect(findUniqueMock).toHaveBeenCalledTimes(1));
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(makePdfMock).not.toHaveBeenCalled();
  }

  beforeEach(() => {
    getSessionUserMock.mockResolvedValue(owner);
  });

  it("is made after the other one, from the version of that moment", async () => {
    const other = anotherPdf();
    const answer = download();
    await waits();

    findUniqueMock.mockResolvedValue({ ...row(), title: "Orchard Norms" });
    await other.finish();
    const res = await answer;
    expect(res.status).toBe(200);
    expect(res.headers.get("content-disposition")).toContain(
      "Orchard Norms Rule.pdf",
    );
    expect(makePdfMock).toHaveBeenCalledTimes(1);
    expect(makePdfMock.mock.calls[0][0].rule.title).toBe("Orchard Norms");
  });

  it("holds up the PDF for invited people, and the other way round", async () => {
    let finish = () => {};
    const pdf = new Promise<Uint8Array>((resolve) => {
      finish = () => resolve(new Uint8Array([1]));
    });
    makePdfMock.mockReturnValueOnce(pdf).mockReturnValueOnce(pdf);
    const findRule = vi.fn(async () => row());
    const db = Object.assign(freePdfLock(), {
      publishedRule: { findUnique: findRule },
    });

    const first = download();
    await vi.waitFor(() => expect(makePdfMock).toHaveBeenCalledTimes(1));
    const copy = makeRuleCopy(db, "rule-1", "https://x.test", makePdfMock);
    const last = download();
    await vi.waitFor(() => expect(findUniqueMock).toHaveBeenCalledTimes(3));
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(findRule).not.toHaveBeenCalled();
    expect(makePdfMock).toHaveBeenCalledTimes(1);

    finish();
    expect((await first).status).toBe(200);
    expect((await copy)?.pdf).toHaveLength(1);
    expect((await last).status).toBe(200);
    expect(makePdfMock).toHaveBeenCalledTimes(3);
  });

  it.each([
    [
      "the Rule was deleted",
      "",
      () => findUniqueMock.mockResolvedValue(null),
      404,
    ],
    [
      "the Rule went to someone else",
      "",
      () => findUniqueMock.mockResolvedValue({ ...row(), userId: "user-2" }),
      404,
    ],
    [
      "the person was logged out",
      "",
      () => getSessionUserMock.mockResolvedValue(null),
      401,
    ],
    [
      "the link was turned off",
      `?t=${token}`,
      () => {
        getSessionUserMock.mockResolvedValue(null);
        findUniqueMock.mockResolvedValue({ ...row(), exportTokenVersion: 1 });
      },
      401,
    ],
  ])("is refused when %s meanwhile", async (_name, query, change, status) => {
    const other = anotherPdf();
    const answer = download("pdf", query);
    await waits();

    change();
    await other.finish();
    expect((await answer).status).toBe(status);
    expect(makePdfMock).not.toHaveBeenCalled();
  });

  it("is refused without waiting when it is not allowed", async () => {
    getSessionUserMock.mockResolvedValue(null);
    const other = anotherPdf();
    expect((await download()).status).toBe(401);
    await other.finish();
  });

  it("makes no PDF for a browser that has gone, and lets the next one through", async () => {
    const other = anotherPdf();
    const browser = new AbortController();
    const gone = download("pdf", "", browser.signal);
    await waits();
    const next = download();

    browser.abort();
    await other.finish();
    const res = await gone;
    expect(res.status).toBe(499);
    expect(await res.text()).toBe("");
    expect((await next).status).toBe(200);
    expect(makePdfMock).toHaveBeenCalledTimes(1);
  });

  it("stops the PDF when the browser leaves, and reports no failure", async () => {
    makePdfMock.mockImplementationOnce(
      (_input, signal: AbortSignal) =>
        new Promise((_resolve, reject) => {
          signal.addEventListener("abort", () => reject(new Error("stopped")));
        }),
    );
    const browser = new AbortController();
    const gone = download("pdf", "", browser.signal);
    await vi.waitFor(() => expect(makePdfMock).toHaveBeenCalled());

    browser.abort();
    expect((await gone).status).toBe(499);
    expect((await download()).status).toBe(200);
  });

  it("is checked again when it had to wait for another process", async () => {
    let free = () => {};
    takeLockMock.mockReturnValueOnce(
      new Promise<void>((resolve) => {
        free = resolve;
      }),
    );
    const answer = download();
    await vi.waitFor(() => expect(takeLockMock).toHaveBeenCalled());

    getSessionUserMock.mockResolvedValue(null);
    free();
    expect((await answer).status).toBe(401);
    expect(makePdfMock).not.toHaveBeenCalled();
  });

  it("makes no PDF for a browser that left while another process made one", async () => {
    let free = () => {};
    takeLockMock.mockReturnValueOnce(
      new Promise<void>((resolve) => {
        free = resolve;
      }),
    );
    const browser = new AbortController();
    const gone = download("pdf", "", browser.signal);
    await vi.waitFor(() => expect(takeLockMock).toHaveBeenCalled());
    const alsoGone = download("pdf", "", browser.signal);
    const next = download();

    browser.abort();
    free();
    expect((await gone).status).toBe(499);
    expect((await alsoGone).status).toBe(499);
    expect((await next).status).toBe(200);
    expect(makePdfMock).toHaveBeenCalledTimes(1);
    expect(takeLockMock).toHaveBeenCalledTimes(2);
  });

  it("fails when the wait was too long, and the next one is made", async () => {
    takeLockMock.mockRejectedValueOnce(new Error("lock timeout"));
    const [failed, next] = await Promise.all([download(), download()]);
    expect(failed.status).toBe(500);
    expect(next.status).toBe(200);
    expect(makePdfMock).toHaveBeenCalledTimes(1);
  });

  it("gets its turn after a PDF that failed", async () => {
    makePdfMock.mockRejectedValueOnce(new Error("no PDF"));
    const [failed, next] = await Promise.all([download(), download()]);
    expect(failed.status).toBe(500);
    expect(next.status).toBe(200);
  });

  it("records an admin's visit once, and only when the PDF is made", async () => {
    getSessionUserMock.mockResolvedValue({
      id: "admin",
      email: "ops@example.org",
    });
    isRuleAdminMock.mockReturnValue(true);
    const other = anotherPdf();
    const answer = download();
    await waits();
    expect(logAdminRuleReadMock).not.toHaveBeenCalled();

    await other.finish();
    expect((await answer).status).toBe(200);
    expect(logAdminRuleReadMock).toHaveBeenCalledTimes(1);
  });

  it("does not hold up Markdown", async () => {
    const other = anotherPdf();
    expect((await download("md")).status).toBe(200);
    expect(findUniqueMock).toHaveBeenCalledTimes(1);
    await other.finish();
  });
});
