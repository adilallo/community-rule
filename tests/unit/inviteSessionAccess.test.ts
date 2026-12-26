import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";

vi.mock("../../lib/server/db", () => ({ prisma: {} }));

/**
 * Who can tell an invitation session from a stranger. `getSession` and
 * `getSessionUser` answer null for one, so anything not named here is closed
 * to it. Before adding a file, decide what a forwarded invitation email may
 * open. `inviteSessionDatabase.test.ts` calls every route with such a session.
 */
const ALLOWED = {
  "asks for the invited reader of one Rule": {
    pattern: /\bgetRuleReader\b/,
    files: [
      "app/(app)/invite/[ruleId]/page.tsx",
      "app/(marketing)/rules/[id]/page.tsx",
      "app/api/rules/[id]/make-copy/route.ts",
      "app/api/rules/[id]/route.ts",
      "app/api/uploads/[id]/route.ts",
      "lib/server/session.ts",
    ],
  },
  "asks for the invitation session itself": {
    pattern: /\bgetInviteSession\b/,
    files: [
      "app/(app)/login/page.tsx",
      "app/api/auth/session/route.ts",
      "app/api/invites/rule-stakeholder/verify/route.ts",
      "lib/server/session.ts",
    ],
  },
  "opens the files of a copy to an invitation session": {
    pattern: /\b(?:openFilesToInviteSession|inviteSessionMayReadFile)\b/,
    files: [
      "app/api/rules/[id]/make-copy/route.ts",
      "app/api/uploads/[id]/route.ts",
      "lib/server/session.ts",
    ],
  },
  "uses the Session table": {
    pattern:
      /\bsession\s*[?!]?\.\s*(?:find|create|update|upsert|delete|count|aggregate|groupBy)\w*\s*\(|\bsessions\s*:|\[\s*["'`]session["'`]\s*\]|\\?"Session\\?"/,
    files: [
      "app/api/user/email-change/verify/route.ts",
      "lib/server/pruneExpiredRecords.ts",
      "lib/server/session.ts",
      "scripts/prune-sessions.ts",
    ],
  },
  "names the session cookie": {
    pattern: /\bSESSION_COOKIE_NAME\b|["']cr_session["']/,
    files: ["lib/server/session.ts"],
  },
  "reads cookies": {
    pattern:
      /\bcookies\b[^;]*?from\s+["']next\/headers["']|import\(\s*["']next\/headers["']|\.cookies\s*[.(]|\.get\(\s*["']cookie["']/i,
    files: [
      "lib/server/anonymousPublish.ts",
      "lib/server/guestRuleClaim.ts",
      "lib/server/session.ts",
      "lib/server/uploads/uploadGrantCookie.ts",
      "lib/server/workshopInquiryAdmin.ts",
    ],
  },
  "takes the session module whole, which hides what it uses": {
    pattern:
      /(?:import|export)\s*\*[^;]*?["'][^"']*\/session["']|export\s*\{[^}]*\}\s*from\s*["'][^"']*\/session["']|import\(\s*["'][^"']*\/session["']/,
    files: [],
  },
} satisfies Record<string, { pattern: RegExp; files: string[] }>;

const root = process.cwd();
const sources = new Map(
  ["app", "lib", "scripts"]
    .flatMap((dir) =>
      readdirSync(path.join(root, dir), {
        recursive: true,
        encoding: "utf8",
      }).map((file) => `${dir}/${file.split(path.sep).join("/")}`),
    )
    .filter((file) => /\.(?:[cm]?[jt]s|[jt]sx)$/.test(file))
    .map((file) => [file, readFileSync(path.join(root, file), "utf8")]),
);

describe("code that can see an invitation session", () => {
  it.each(Object.entries(ALLOWED))(
    "only these files: %s",
    (_what, { pattern, files }) => {
      const found = [...sources]
        .filter(([, source]) => pattern.test(source))
        .map(([file]) => file);
      expect(found.sort()).toEqual([...files].sort());
    },
  );

  it.each([
    ["uses the Session table", "await prisma.session.findFirst({ where })"],
    [
      "uses the Session table",
      "const { session } = prisma; session.findMany()",
    ],
    ["uses the Session table", "tx.session\n  .updateMany({ data })"],
    ["uses the Session table", 'prisma["session"].count()'],
    [
      "uses the Session table",
      "user.findFirst({ include: { sessions: true } })",
    ],
    ["uses the Session table", '$queryRaw`SELECT * FROM "Session"`'],
    ["reads cookies", 'import { headers, cookies } from "next/headers";'],
    ["reads cookies", 'import { cookies as jar } from "next/headers";'],
    ["reads cookies", 'request.cookies.get("cr_session")'],
    ["reads cookies", '(await headers()).get("Cookie")'],
    [
      "takes the session module whole, which hides what it uses",
      'import * as session from "../../lib/server/session";',
    ],
    [
      "takes the session module whole, which hides what it uses",
      'export { getRuleReader } from "./session";',
    ],
  ] as const)("would notice code that %s: %s", (what, code) => {
    expect(ALLOWED[what].pattern.test(code)).toBe(true);
  });

  // A new way to read a session has to be weighed here before a route uses it.
  it("knows every function of the session module", async () => {
    expect(
      Object.keys(await import("../../lib/server/session")).sort(),
    ).toEqual([
      "SESSION_COOKIE_NAME",
      "clearSessionCookie",
      "createSessionForUser",
      "destroySessionFromRequest",
      "getInviteSession",
      "getRuleReader",
      "getSession",
      "getSessionUser",
      "getValidatedSessionTokenHashForUser",
      "inviteSessionMayReadFile",
      "openFilesToInviteSession",
      "pruneExpiredSessions",
      "setPendingGuestClaimHashes",
      "setSessionCookie",
    ]);
  });
});
