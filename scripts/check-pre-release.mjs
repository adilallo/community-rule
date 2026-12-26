import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { resolve } from "node:path";

const [name, port, operation, ...files] = process.argv.slice(2);
const selectors = ["CLOUDRON_POSTGRESQL_URL", "TEST_DATABASE_URL", "DATABASE_URL"];

// Validate before loading Prisma, which can populate missing settings from .env.
// Require the exact generated URL, including the loopback host and mapped port.
// This also excludes alternate hosts, socket options and other URL parameters.
async function preflight(env) {
  const url = new URL(env.CLOUDRON_POSTGRESQL_URL);
  const target = `postgresql://postgres:${url.password}@127.0.0.1:${port}/${name}`;
  if (!/^[a-f0-9]{48}$/.test(url.password) || !selectors.every((key) => env[key] === target)) {
    return false;
  }

  const { PrismaClient } = createRequire(import.meta.url)("@prisma/client");
  const client = new PrismaClient({ datasourceUrl: target, log: [] });
  try {
    const rows = await client.$queryRaw`
      SELECT current_database()::text AS name, inet_server_port() AS port
    `;
    // The server sees its internal port. The client uses Docker's published port.
    return rows.length === 1 && rows[0].name === name && rows[0].port === 5432;
  } finally {
    await client.$disconnect();
  }
}

// File status alone can be "passed" even when describe.skipIf skipped every test.
function checkReport(report, files) {
  let ok = report.success && report.testResults.length === files.length;
  for (const file of files) {
    const suite = report.testResults.find((result) => result.name === resolve(file));
    if (!suite) {
      console.error(`MISSING ${file}`);
      ok = false;
      continue;
    }
    const tests = suite.assertionResults;
    const passed = tests.filter((test) => test.status === "passed").length;
    const failed = tests.filter((test) => test.status === "failed").length;
    const skipped = tests.length - passed - failed;
    const success = suite.status === "passed" && passed > 0 && passed === tests.length;
    console.log(
      `${success ? "PASS" : "FAIL"} ${file} (${passed} passed, ${failed} failed, ${skipped} skipped)`,
    );
    if (!success) ok = false;
  }
  return ok;
}

async function run() {
  const testing = operation === "test";
  if (
    !/^cr_maint_614_[A-Za-z0-9]{12}$/.test(name) ||
    !/^[1-9]\d{0,4}$/.test(port) || Number(port) > 65535 ||
    !["test", "migrate", "probe"].includes(operation) ||
    testing !== (files.length > 0) ||
    !files.every((file) => /^tests\/unit\/[\w.-]+\.test\.ts$/.test(file))
  ) {
    console.error("Invalid disposable database check arguments.");
    return 1;
  }

  // Snapshot the clean invocation before loading Prisma. The CLI and tests
  // open independent connections, so their target is checked beforehand only.
  const env = { ...process.env };
  if (!(await preflight(env).catch(() => false))) {
    console.error(`Database ${name} port ${port} refused`);
    return 1;
  }
  console.log(`Database ${name} port ${port} checked beforehand only`);

  const commands = {
    migrate: ["migrate", "deploy", "--schema", "prisma/schema.prisma"],
    probe: ["db", "execute", "--stdin", "--schema", "prisma/schema.prisma"],
    test: [
      "run", "--no-file-parallelism", "--no-coverage", "--no-allowOnly",
      "--silent", "--reporter=json", ...files,
    ],
  };
  // Prisma prints connection details. Emit only fixed errors and suite counts.
  const tool = testing ? "vitest" : "prisma";
  const result = spawnSync(`./node_modules/.bin/${tool}`, commands[operation], {
    env,
    input: operation === "probe" ? "SELECT 1;\n" : undefined,
    stdio: ["pipe", testing ? "pipe" : "ignore", "ignore"],
    encoding: "utf8",
    maxBuffer: 16 * 1024 * 1024,
  });
  if (result.status !== 0) {
    const reason = result.status === null ? "interrupted or unavailable" : `exit ${result.status}`;
    console.error(`${tool} ${operation} failed (${reason}).`);
  }
  if (testing) {
    try {
      if (!checkReport(JSON.parse(result.stdout), files)) {
        console.error("Vitest reported missing, failed or skipped checks.");
        return result.status || 1;
      }
    } catch {
      console.error("Vitest did not return a valid test report.");
      return result.status || 1;
    }
  }
  return result.status ?? 1;
}

process.exitCode = await run().catch(() => {
  console.error("Could not complete the disposable database check.");
  return 1;
});
