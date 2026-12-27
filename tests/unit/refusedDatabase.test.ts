import { execFile } from "node:child_process";
import path from "node:path";
import { expect, it } from "vitest";

/**
 * Nothing listens on this port, so a file that writes or deletes in spite of
 * the refusal adds "Can't reach database server" to its errors.
 */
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
        env: { ...process.env, NO_COLOR: "1", TEST_DATABASE_URL: REFUSED },
      },
      (err, stdout, stderr) =>
        resolve({ code: err?.code ?? 0, output: stdout + stderr }),
    );
  });
}

it.each([
  "tests/unit/guestFinishDatabase.test.ts",
  "tests/unit/inviteSessionDatabase.test.ts",
  "tests/unit/loginLinkUploadsDatabase.test.ts",
])(
  "%s runs and deletes nothing on a refused database",
  async (file) => {
    const { code, output } = await runWithRefusedDatabase(file);
    expect(code).toBe(1);
    expect(output).toContain("must name a throwaway database");
    expect(output).toMatch(/Tests +\d+ skipped/);
    expect(output).not.toContain("Can't reach database server");
  },
  60_000,
);
