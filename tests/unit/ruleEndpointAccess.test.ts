import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ruleExportToken } from "../../lib/server/ruleExportToken";
import { RULE_VISIBILITY, type RuleVisibility } from "../../lib/ruleVisibility";

const PEPPER = "test-pepper-16chars";
const findUniqueMock = vi.fn();
const findStakeholderMock = vi.fn();
const writeMock = vi.fn();
const auditMock = vi.fn();
const getSessionUserMock = vi.fn();

vi.mock("../../lib/server/env", () => ({
  isDatabaseConfigured: () => true,
  getSessionPepper: () => PEPPER,
  getRuleAdminEmails: () => ["ops@example.org"],
}));

vi.mock("../../lib/server/db", () => ({
  prisma: {
    $transaction: async (work: unknown) =>
      typeof work === "function"
        ? work((await import("../../lib/server/db")).prisma)
        : Promise.all(work as Promise<unknown>[]),
    // The lock a PDF takes.
    $executeRaw: async () => 1,
    publishedRule: {
      findUnique: (...args: unknown[]) => findUniqueMock(...args),
      create: (...args: unknown[]) => writeMock(...args),
      update: (...args: unknown[]) => writeMock(...args),
      delete: (...args: unknown[]) => writeMock(...args),
    },
    ruleStakeholder: {
      findFirst: (...args: unknown[]) => findStakeholderMock(...args),
      update: (...args: unknown[]) => writeMock(...args),
      delete: (...args: unknown[]) => writeMock(...args),
    },
    adminRuleReadLog: {
      create: (...args: unknown[]) => auditMock(...args),
    },
  },
}));

vi.mock("../../lib/server/session", () => ({
  getSessionUser: () => getSessionUserMock(),
  getRuleReader: async () => ({
    user: await getSessionUserMock(),
    isInviteSession: false,
  }),
}));

vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => undefined }),
}));

import { DELETE, GET, PATCH } from "../../app/api/rules/[id]/route";
import { PATCH as PATCH_AGREEMENT } from "../../app/api/rules/[id]/agreement/route";
import { POST as DUPLICATE } from "../../app/api/rules/[id]/duplicate/route";
import { GET as EXPORT } from "../../app/api/rules/[id]/export/[format]/route";
import {
  GET as GET_SHARE,
  PATCH as PATCH_SHARE,
} from "../../app/api/rules/[id]/share/route";
import { DELETE as DELETE_READER } from "../../app/api/rules/[id]/stakeholders/[stakeholderId]/route";
import { POST as RESEND } from "../../app/api/rules/[id]/stakeholders/[stakeholderId]/resend/route";

const stranger = { id: "stranger-1", email: "stranger@example.org" };
const reader = { id: "reader-1", email: "reader@example.org" };
const owner = { id: "owner-1", email: "owner@example.org" };
const admin = {
  id: "admin-1",
  email: "ops@example.org",
  sessionKind: "login",
};
const invitedAdmin = [{ id: "st-2", email: admin.email, userId: admin.id }];

function row(overrides: Record<string, unknown> = {}) {
  return {
    id: "rule-1",
    title: "Garden Norms",
    summary: "We share tools.",
    document: { sections: [] },
    createdAt: new Date("2026-11-08T00:00:00.000Z"),
    updatedAt: new Date("2026-11-08T00:00:00.000Z"),
    userId: owner.id,
    claimTokenHash: null,
    visibility: RULE_VISIBILITY.private as RuleVisibility,
    shareSlug: null,
    exportTokenVersion: 0,
    agreementRecordedAt: null,
    agreementDate: null,
    agreementHow: null,
    agreementChanged: false,
    user: { email: owner.email },
    stakeholders: [{ id: "st-1", email: reader.email, userId: reader.id }],
    ...overrides,
  };
}

function request(method: string, path = "", body?: unknown) {
  return new NextRequest(`https://x.test/api/rules/rule-1${path}`, {
    method,
    ...(body === undefined
      ? {}
      : {
          headers: { "content-type": "application/json" },
          body: JSON.stringify(body),
        }),
  });
}

const ctx = { params: Promise.resolve({ id: "rule-1" }) };
const readerCtx = {
  params: Promise.resolve({ id: "rule-1", stakeholderId: "st-1" }),
};

function exportRule(format: string, query = "") {
  return EXPORT(request("GET", `/export/${format}${query}`), {
    params: Promise.resolve({ id: "rule-1", format }),
  });
}

const endpoints: Array<[string, () => Promise<Response>]> = [
  ["GET share", () => GET_SHARE(request("GET", "/share"), ctx)],
  [
    "PATCH share",
    () =>
      PATCH_SHARE(request("PATCH", "/share", { visibility: "private" }), ctx),
  ],
  [
    "PATCH share with an invalid body",
    () => PATCH_SHARE(request("PATCH", "/share", {}), ctx),
  ],
  ["GET export/pdf", () => exportRule("pdf")],
  ["GET export/md", () => exportRule("md")],
  [
    "PATCH Rule",
    () =>
      PATCH(
        request("PATCH", "", { title: "T", summary: null, document: {} }),
        ctx,
      ),
  ],
  ["DELETE Rule", () => DELETE(request("DELETE"), ctx)],
  ["POST duplicate", () => DUPLICATE(request("POST", "/duplicate"), ctx)],
  [
    "PATCH agreement",
    () => PATCH_AGREEMENT(request("PATCH", "/agreement", {}), ctx),
  ],
  [
    "DELETE reader",
    () => DELETE_READER(request("DELETE", "/stakeholders/st-1"), readerCtx),
  ],
  [
    "POST resend invitation",
    () => RESEND(request("POST", "/stakeholders/st-1/resend"), readerCtx),
  ],
];

function storeRule(rule: ReturnType<typeof row> | null) {
  findUniqueMock.mockResolvedValue(rule);
  findStakeholderMock.mockResolvedValue(
    rule ? { id: "st-1", email: reader.email, acceptedAt: null, rule } : null,
  );
}

function featureRule(stored: ReturnType<typeof row>) {
  storeRule(stored);
  writeMock.mockImplementation(async () => {
    storeRule({ ...stored, visibility: RULE_VISIBILITY.public_and_featured });
  });
  return PATCH_SHARE(
    request("PATCH", "/share", { visibility: "public_and_featured" }),
    ctx,
  );
}

function recordAgreement(stored: ReturnType<typeof row>) {
  storeRule(stored);
  writeMock.mockResolvedValue({
    agreementRecordedAt: new Date("2026-11-09T00:00:00.000Z"),
    agreementDate: null,
    agreementHow: null,
    agreementChanged: false,
  });
  return PATCH_AGREEMENT(
    request("PATCH", "/agreement", { date: "", how: "" }),
    ctx,
  );
}

async function answer(res: Response) {
  return { status: res.status, body: await res.text() };
}

beforeEach(() => {
  findUniqueMock.mockReset();
  findStakeholderMock.mockReset();
  writeMock.mockReset();
  auditMock.mockReset();
  getSessionUserMock.mockReset();
  auditMock.mockResolvedValue({});
});

describe.each(endpoints)("%s", (_name, call) => {
  it.each([
    ["private", RULE_VISIBILITY.private],
    ["shared-by-link", RULE_VISIBILITY.shared_by_link],
  ])(
    "gives a signed-in stranger the missing-Rule answer for a %s Rule",
    async (_label, visibility) => {
      getSessionUserMock.mockResolvedValue(stranger);
      storeRule(null);
      const missing = await answer(await call());
      storeRule(row({ visibility }));
      const unreadable = await answer(await call());
      expect(missing.status).toBe(404);
      expect(unreadable).toEqual(missing);
      expect(writeMock).not.toHaveBeenCalled();
    },
  );

  it("gives a signed-out visitor one answer whether or not the Rule exists", async () => {
    getSessionUserMock.mockResolvedValue(null);
    storeRule(null);
    const missing = await answer(await call());
    storeRule(row());
    expect(await answer(await call())).toEqual(missing);
    expect(missing.status).toBe(401);
    expect(writeMock).not.toHaveBeenCalled();
  });

  it("refuses an invited reader without pretending the Rule is missing", async () => {
    getSessionUserMock.mockResolvedValue(reader);
    storeRule(row());
    expect((await call()).status).toBe(403);
    expect(writeMock).not.toHaveBeenCalled();
  });
});

describe("admin read log", () => {
  it.each(["pdf", "md"])("records one row for a private %s export", async (format) => {
    getSessionUserMock.mockResolvedValue(admin);
    storeRule(row());
    expect((await exportRule(format)).status).toBe(200);
    expect(auditMock).toHaveBeenCalledTimes(1);
    expect(auditMock).toHaveBeenCalledWith({
      data: {
        ruleId: "rule-1",
        adminEmail: admin.email,
        adminUserId: admin.id,
        path: `/api/rules/rule-1/export/${format}`,
      },
    });
  });

  it("never stores an export token in the logged path", async () => {
    getSessionUserMock.mockResolvedValue(admin);
    storeRule(row());
    const token = ruleExportToken("rule-1", PEPPER, 0);
    expect((await exportRule("md", `?t=${token}`)).status).toBe(200);
    expect(auditMock).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(auditMock.mock.calls)).not.toContain(token);
  });

  it("records one row when an admin reads a private Rule's share settings", async () => {
    getSessionUserMock.mockResolvedValue(admin);
    storeRule(row());
    expect((await GET_SHARE(request("GET", "/share"), ctx)).status).toBe(200);
    expect(auditMock).toHaveBeenCalledTimes(1);
  });

  it("records one row when an admin features a private Rule", async () => {
    getSessionUserMock.mockResolvedValue(admin);
    expect((await featureRule(row())).status).toBe(200);
    expect(auditMock).toHaveBeenCalledTimes(1);
  });

  it("records one row when an admin records agreement on a private Rule", async () => {
    getSessionUserMock.mockResolvedValue(admin);
    expect((await recordAgreement(row())).status).toBe(200);
    expect(auditMock).toHaveBeenCalledTimes(1);
    expect(auditMock.mock.calls[0]?.[0]).toMatchObject({
      data: { path: "/api/rules/rule-1/agreement" },
    });
  });

  describe("for an admin who is also invited", () => {
    const stored = row({ stakeholders: invitedAdmin });

    beforeEach(() => {
      getSessionUserMock.mockResolvedValue(admin);
      storeRule(stored);
    });

    it.each<[string, () => Promise<Response>]>([
      ["exports", () => exportRule("md")],
      ["reads share settings", () => GET_SHARE(request("GET", "/share"), ctx)],
      ["features", () => featureRule(stored)],
      ["records agreement", () => recordAgreement(stored)],
    ])("records one row when they use admin rights: %s", async (_name, act) => {
      expect((await act()).status).toBe(200);
      expect(auditMock).toHaveBeenCalledTimes(1);
    });

    it("stays empty when they open the Rule, as any invited reader can", async () => {
      expect((await GET(request("GET"), ctx)).status).toBe(200);
      expect(auditMock).not.toHaveBeenCalled();
    });

    it("stays empty when a mailed token, not admin rights, allows the export", async () => {
      const token = ruleExportToken("rule-1", PEPPER, 0);
      expect((await exportRule("md", `?t=${token}`)).status).toBe(200);
      expect(auditMock).not.toHaveBeenCalled();
    });

    it("records one row when the mailed token has stopped working", async () => {
      storeRule(row({ stakeholders: invitedAdmin, exportTokenVersion: 1 }));
      const token = ruleExportToken("rule-1", PEPPER, 0);
      expect((await exportRule("md", `?t=${token}`)).status).toBe(200);
      expect(auditMock).toHaveBeenCalledTimes(1);
    });
  });

  it("stays empty when a mailed token opens an export for anyone else", async () => {
    storeRule(row());
    const token = ruleExportToken("rule-1", PEPPER, 0);
    for (const user of [null, stranger, reader, owner]) {
      getSessionUserMock.mockResolvedValue(user);
      expect((await exportRule("md", `?t=${token}`)).status).toBe(200);
    }
    expect(auditMock).not.toHaveBeenCalled();
  });

  it("stays empty when an admin owns the Rule", async () => {
    getSessionUserMock.mockResolvedValue(admin);
    const own = row({ userId: admin.id });
    storeRule(own);
    expect((await exportRule("md")).status).toBe(200);
    expect((await GET_SHARE(request("GET", "/share"), ctx)).status).toBe(200);
    expect((await recordAgreement(own)).status).toBe(200);
    expect((await featureRule(own)).status).toBe(200);
    expect(auditMock).not.toHaveBeenCalled();
  });

  it("stays empty for the owner and for a public Rule", async () => {
    getSessionUserMock.mockResolvedValue(owner);
    storeRule(row());
    expect((await exportRule("md")).status).toBe(200);
    getSessionUserMock.mockResolvedValue(admin);
    storeRule(row({ visibility: RULE_VISIBILITY.public_and_featured }));
    expect((await exportRule("md")).status).toBe(200);
    expect(auditMock).not.toHaveBeenCalled();
  });
});

describe("when the admin read log cannot be written", () => {
  const token = ruleExportToken("rule-1", PEPPER, 0);

  beforeEach(() => {
    auditMock.mockRejectedValue(new Error("log table unavailable"));
  });

  it.each<[string, () => Promise<Response>]>([
    ["opening the Rule", () => GET(request("GET"), ctx)],
    ["the PDF export", () => exportRule("pdf")],
    ["the Markdown export", () => exportRule("md")],
    ["an export with a mailed token", () => exportRule("md", `?t=${token}`)],
    ["share settings", () => GET_SHARE(request("GET", "/share"), ctx)],
    ["featuring", () => featureRule(row())],
    ["recording agreement", () => recordAgreement(row())],
  ])("refuses an admin %s", async (_name, act) => {
    getSessionUserMock.mockResolvedValue(admin);
    storeRule(row());
    const { status, body } = await answer(await act());
    expect(status).toBe(500);
    expect(JSON.parse(body)).toMatchObject({ error: { code: "internal_error" } });
    expect(body).not.toContain("Garden Norms");
    expect(body).not.toContain(reader.email);
    expect(writeMock).not.toHaveBeenCalled();
  });

  it("changes nothing for the owner", async () => {
    getSessionUserMock.mockResolvedValue(owner);
    storeRule(row());
    expect((await GET(request("GET"), ctx)).status).toBe(200);
    expect((await exportRule("md")).status).toBe(200);
    expect((await GET_SHARE(request("GET", "/share"), ctx)).status).toBe(200);
    expect((await recordAgreement(row())).status).toBe(200);
    expect(
      (
        await PATCH_SHARE(
          request("PATCH", "/share", { visibility: "private" }),
          ctx,
        )
      ).status,
    ).toBe(200);
  });

  it("changes nothing for an invited reader, invited admin or mailed link", async () => {
    storeRule(row({ stakeholders: [...row().stakeholders, ...invitedAdmin] }));
    for (const user of [reader, admin]) {
      getSessionUserMock.mockResolvedValue(user);
      expect((await GET(request("GET"), ctx)).status).toBe(200);
      expect((await exportRule("md", `?t=${token}`)).status).toBe(200);
    }
    getSessionUserMock.mockResolvedValue(null);
    expect((await exportRule("md", `?t=${token}`)).status).toBe(200);
  });
});
