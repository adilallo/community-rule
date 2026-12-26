import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { NextRequest } from "next/server";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { RULE_VISIBILITY } from "../../lib/ruleVisibility";

const findSessionMock = vi.fn();
const findRuleMock = vi.fn();
const listRulesMock = vi.fn();
const findStakeholderMock = vi.fn();
const findUploadMock = vi.fn();
const writeMock = vi.fn();
const auditMock = vi.fn();

vi.mock("../../lib/server/db", () => ({
  prisma: {
    $transaction: async (work: unknown) =>
      typeof work === "function"
        ? work((await import("../../lib/server/db")).prisma)
        : Promise.all(work as Promise<unknown>[]),
    session: {
      findUnique: (...args: unknown[]) => findSessionMock(...args),
    },
    publishedRule: {
      findUnique: (...args: unknown[]) => findRuleMock(...args),
      findMany: (...args: unknown[]) => listRulesMock(...args),
      create: (...args: unknown[]) => writeMock(...args),
      update: (...args: unknown[]) => writeMock(...args),
      delete: (...args: unknown[]) => writeMock(...args),
    },
    ruleStakeholder: {
      findFirst: (...args: unknown[]) => findStakeholderMock(...args),
      update: (...args: unknown[]) => writeMock(...args),
      delete: (...args: unknown[]) => writeMock(...args),
    },
    upload: { findUnique: (...args: unknown[]) => findUploadMock(...args) },
    adminRuleReadLog: { create: (...args: unknown[]) => auditMock(...args) },
  },
}));

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      name === "cr_session" ? { value: "session-token" } : undefined,
  }),
}));

vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("page:not-found");
  },
  redirect: (to: string) => {
    throw new Error(`page:redirect ${to}`);
  },
}));

import RulePage from "../../app/(marketing)/rules/[id]/page";
import { GET as GET_COUNTS } from "../../app/api/ops/rule-counts/route";
import { PATCH as PATCH_AGREEMENT } from "../../app/api/rules/[id]/agreement/route";
import { POST as DUPLICATE } from "../../app/api/rules/[id]/duplicate/route";
import { GET as EXPORT } from "../../app/api/rules/[id]/export/[format]/route";
import { DELETE, GET, PATCH } from "../../app/api/rules/[id]/route";
import {
  GET as GET_SHARE,
  PATCH as PATCH_SHARE,
} from "../../app/api/rules/[id]/share/route";
import { POST as RESEND } from "../../app/api/rules/[id]/stakeholders/[stakeholderId]/resend/route";
import { DELETE as DELETE_READER } from "../../app/api/rules/[id]/stakeholders/[stakeholderId]/route";
import { GET as GET_UPLOAD } from "../../app/api/uploads/[id]/route";

const UPLOAD_ID = "0b7e7c1e-6f0f-4b7a-9a35-0a4f0c6f2d11";
const OPS_TOKEN = "ops-token-for-tests";
const admin = { id: "admin-1", email: "ops@example.org" };
const owner = { id: "owner-1", email: "owner@example.org" };

const privateRule = {
  id: "rule-1",
  title: "Garden Norms",
  summary: "We share tools.",
  document: { sections: [] },
  createdAt: new Date("2026-11-08T00:00:00.000Z"),
  updatedAt: new Date("2026-11-08T00:00:00.000Z"),
  userId: owner.id,
  claimTokenHash: null,
  visibility: RULE_VISIBILITY.private,
  shareSlug: null,
  exportTokenVersion: 0,
  agreementRecordedAt: null,
  agreementDate: null,
  agreementHow: null,
  agreementChanged: false,
  user: { email: owner.email },
  stakeholders: [{ id: "st-1", email: "reader@example.org", userId: "reader-1" }],
};
const ruleWithInvitedAdmin = {
  ...privateRule,
  stakeholders: [{ id: "st-2", email: admin.email, userId: admin.id }],
};

function openSession(kind: "login" | "invite") {
  findSessionMock.mockResolvedValue({
    tokenHash: "hash",
    kind,
    expiresAt: new Date(Date.now() + 60_000),
    pendingGuestClaimHashes: null,
    user: admin,
  });
}

function storeRule(rule: typeof privateRule) {
  findRuleMock.mockResolvedValue(rule);
  findStakeholderMock.mockResolvedValue({
    id: "st-1",
    email: "reader@example.org",
    acceptedAt: null,
    rule,
  });
}

function request(method: string, url: string, body?: unknown) {
  return new NextRequest(`https://x.test${url}`, {
    method,
    ...(body === undefined
      ? {}
      : {
          headers: { "content-type": "application/json" },
          body: JSON.stringify(body),
        }),
  });
}

const rule = "/api/rules/rule-1";
const ctx = { params: Promise.resolve({ id: "rule-1" }) };
const readerCtx = {
  params: Promise.resolve({ id: "rule-1", stakeholderId: "st-1" }),
};

const counts = (authorization?: string) =>
  GET_COUNTS(
    new NextRequest("https://x.test/api/ops/rule-counts", {
      headers: authorization ? { authorization } : undefined,
    }),
    undefined,
  );
const openRule = () => GET(request("GET", rule), ctx);
const openRulePage = () =>
  RulePage({ params: Promise.resolve({ id: "rule-1" }) });
const exportAs = (format: string) =>
  EXPORT(request("GET", `${rule}/export/${format}`), {
    params: Promise.resolve({ id: "rule-1", format }),
  });
const openShare = () => GET_SHARE(request("GET", `${rule}/share`), ctx);
const feature = () =>
  PATCH_SHARE(
    request("PATCH", `${rule}/share`, { visibility: "public_and_featured" }),
    ctx,
  );
const recordAgreement = () =>
  PATCH_AGREEMENT(
    request("PATCH", `${rule}/agreement`, { date: "", how: "" }),
    ctx,
  );
const openFile = () =>
  GET_UPLOAD(request("GET", `/api/uploads/${UPLOAD_ID}`), {
    params: Promise.resolve({ id: UPLOAD_ID }),
  });

const adminActions: Array<[string, () => Promise<Response>]> = [
  ["opening the Rule", openRule],
  ["the PDF export", () => exportAs("pdf")],
  ["the Markdown export", () => exportAs("md")],
  ["share settings", openShare],
  ["featuring", feature],
  ["recording agreement", recordAgreement],
  ["a file on the Rule", openFile],
];

/** Admins may not do these either, but the refusal tells them the Rule exists. */
const refusedActions: Array<[string, () => Promise<Response>]> = [
  [
    "editing the Rule",
    () =>
      PATCH(
        request("PATCH", rule, { title: "T", summary: null, document: {} }),
        ctx,
      ),
  ],
  ["deleting the Rule", () => DELETE(request("DELETE", rule), ctx)],
  ["duplicating", () => DUPLICATE(request("POST", `${rule}/duplicate`), ctx)],
  [
    "removing a reader",
    () =>
      DELETE_READER(request("DELETE", `${rule}/stakeholders/st-1`), readerCtx),
  ],
  [
    "resending an invitation",
    () =>
      RESEND(request("POST", `${rule}/stakeholders/st-1/resend`), readerCtx),
  ],
];

let uploadRoot = "";

beforeAll(async () => {
  uploadRoot = await mkdtemp(path.join(tmpdir(), "admin-login-session-"));
  await writeFile(path.join(uploadRoot, `${UPLOAD_ID}.png`), "png");
});

afterAll(() => rm(uploadRoot, { recursive: true, force: true }));

beforeEach(() => {
  vi.stubEnv("SESSION_SECRET", "test-pepper-16chars");
  vi.stubEnv("CLOUDRON_POSTGRESQL_URL", "postgresql://test.invalid/none");
  vi.stubEnv("RULE_ADMIN_EMAILS", admin.email);
  vi.stubEnv("OPS_PRUNE_TOKEN", OPS_TOKEN);
  vi.stubEnv("UPLOAD_ROOT", uploadRoot);
  for (const mock of [
    findSessionMock,
    findRuleMock,
    listRulesMock,
    findStakeholderMock,
    findUploadMock,
    writeMock,
    auditMock,
  ]) {
    mock.mockReset();
  }
  storeRule(privateRule);
  listRulesMock.mockResolvedValue([]);
  findUploadMock.mockResolvedValue({
    id: UPLOAD_ID,
    userId: owner.id,
    draftId: null,
    ruleId: "rule-1",
    rule: { visibility: RULE_VISIBILITY.private },
    draft: null,
  });
  writeMock.mockResolvedValue({
    agreementRecordedAt: new Date("2026-11-09T00:00:00.000Z"),
    agreementDate: null,
    agreementHow: null,
    agreementChanged: false,
  });
  auditMock.mockResolvedValue({});
});

afterEach(() => vi.unstubAllEnvs());

describe("a named admin whose session began from an invitation", () => {
  beforeEach(() => openSession("invite"));

  it("cannot read the Rule counts", async () => {
    expect((await counts()).status).toBe(401);
    expect(listRulesMock).not.toHaveBeenCalled();
  });

  it.each([...adminActions, ...refusedActions])(
    "gets the missing-Rule answer on someone else's private Rule: %s",
    async (_name, act) => {
      expect((await act()).status).toBe(404);
      expect(writeMock).not.toHaveBeenCalled();
      expect(auditMock).not.toHaveBeenCalled();
    },
  );

  it("cannot open someone else's private Rule page", async () => {
    await expect(openRulePage()).rejects.toThrow("page:not-found");
    expect(auditMock).not.toHaveBeenCalled();
  });

  describe("on the Rule they were invited to", () => {
    beforeEach(() => storeRule(ruleWithInvitedAdmin));

    it.each([
      ["the Rule", openRule],
      ["a file on the Rule", openFile],
    ])("still opens %s, with no admin visit logged", async (_name, act) => {
      expect((await act()).status).toBe(200);
      expect(auditMock).not.toHaveBeenCalled();
    });

    it("still goes to the invited page", async () => {
      await expect(openRulePage()).rejects.toThrow(
        "page:redirect /invite/rule-1",
      );
    });

    it.each([
      ["export", () => exportAs("md")],
      ["open share settings", openShare],
      ["feature it", feature],
      ["record agreement", recordAgreement],
    ])("cannot %s, like any invited reader", async (_name, act) => {
      expect((await act()).status).toBe(403);
      expect(writeMock).not.toHaveBeenCalled();
    });
  });
});

describe("a named admin who logged in", () => {
  beforeEach(() => openSession("login"));

  it("reads the Rule counts", async () => {
    expect((await counts()).status).toBe(200);
  });

  it.each(adminActions)(
    "keeps this right on a private Rule, and it is logged: %s",
    async (_name, act) => {
      expect((await act()).status).toBe(200);
      expect(auditMock).toHaveBeenCalled();
    },
  );

  it.each(refusedActions)("is still refused %s", async (_name, act) => {
    expect((await act()).status).toBe(403);
    expect(writeMock).not.toHaveBeenCalled();
  });
});

it("the ops token still reads the Rule counts from an invitation session", async () => {
  openSession("invite");
  expect((await counts(`Bearer ${OPS_TOKEN}`)).status).toBe(200);
});
