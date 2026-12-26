import { execFile } from "node:child_process";
import path from "node:path";
import { expect, it } from "vitest";

// A host override must be rejected before Prisma tries to connect.
const refused = "postgresql://127.0.0.1:1/made_up?host=127.0.0.1";

it.each([
  "seedPilotRules",
  "seedTeamRule",
  "draftCleanup",
  "draftReplace",
  "publishedRuleVersion",
  "emailedLinks",
  "ruleAccess",
  "ruleCounts",
  "ruleFollowUp",
])("%s refuses the target before setup and teardown", async (suite) => {
  const result = await new Promise<{ code: unknown; output: string }>(
    (resolve) => {
      execFile(
        process.execPath,
        [
          path.resolve("node_modules/vitest/vitest.mjs"),
          "run",
          `tests/unit/${suite}Database.test.ts`,
          "--no-coverage",
          "--reporter=default",
        ],
        {
          env: {
            PATH: process.env.PATH,
            NODE_ENV: "test",
            NO_COLOR: "1",
            TEST_DATABASE_URL: refused,
            CLOUDRON_POSTGRESQL_URL: refused,
            DATABASE_URL: refused,
          },
          timeout: 45_000,
        },
        (error, stdout, stderr) =>
          resolve({ code: error?.code ?? 0, output: stdout + stderr }),
      );
    },
  );

  // Keep the child's diagnostics out of assertion failures.
  expect(result.code).toBe(1);
  expect(result.output.includes("must name a throwaway database")).toBe(true);
  expect(/Tests +\d+ skipped/.test(result.output)).toBe(true);
  expect(result.output.includes("Can't reach database server")).toBe(false);
});
