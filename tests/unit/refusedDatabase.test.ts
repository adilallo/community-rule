import { execFile } from "node:child_process";
import path from "node:path";
import { expect, it } from "vitest";

// A host override must be rejected before Prisma tries to connect.
const REFUSED = "postgresql://127.0.0.1:1/made_up?host=127.0.0.1";

function runWithRefusedDatabase(file: string) {
  return new Promise<{ code: unknown; output: string }>((resolve) => {
    execFile(
      process.execPath,
      [
        path.resolve("node_modules/vitest/vitest.mjs"),
        "run",
        file,
        "--coverage.enabled=false",
        "--reporter=default",
      ],
      {
        env: {
          PATH: process.env.PATH,
          NODE_ENV: "test",
          NO_COLOR: "1",
          TEST_DATABASE_URL: REFUSED,
          CLOUDRON_POSTGRESQL_URL: REFUSED,
          DATABASE_URL: REFUSED,
        },
        timeout: 45_000,
      },
      (err, stdout, stderr) =>
        resolve({ code: err?.code ?? 0, output: stdout + stderr }),
    );
  });
}

it.each([
  "tests/unit/guestFinishDatabase.test.ts",
  "tests/unit/invitationAccountDatabase.test.ts",
  "tests/unit/inviteSessionDatabase.test.ts",
  "tests/unit/loginLinkUploadsDatabase.test.ts",
  "tests/unit/seedPilotRulesDatabase.test.ts",
  "tests/unit/seedTeamRuleDatabase.test.ts",
  "tests/unit/draftCleanupDatabase.test.ts",
  "tests/unit/draftReplaceDatabase.test.ts",
  "tests/unit/publishedRuleVersionDatabase.test.ts",
  "tests/unit/emailedLinksDatabase.test.ts",
  "tests/unit/ruleAccessDatabase.test.ts",
  "tests/unit/ruleCountsDatabase.test.ts",
  "tests/unit/ruleFollowUpDatabase.test.ts",
  "tests/unit/uploadCleanupDatabase.test.ts",
])(
  "%s runs and deletes nothing on a refused database",
  async (file) => {
    const { code, output } = await runWithRefusedDatabase(file);
    expect(code).toBe(1);
    // Keep child diagnostics out of assertion failures.
    expect(output.includes("must name a throwaway database")).toBe(true);
    expect(/Tests +\d+ skipped/.test(output)).toBe(true);
    expect(output.includes("Can't reach database server")).toBe(false);
  },
  60_000,
);
