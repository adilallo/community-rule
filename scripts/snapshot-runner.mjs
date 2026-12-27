// Runs only inside the disposable Playwright container. The host sends a
// generated password on stdin, never a connection string or a dotenv file.
import { PrismaClient } from "@prisma/client";
import { spawn, spawnSync } from "node:child_process";
import console from "node:console";
import { createHash } from "node:crypto";
import { accessSync, constants, readFileSync, writeFileSync } from "node:fs";
import { get } from "node:https";
import { delimiter, dirname, join, resolve } from "node:path";
import process from "node:process";
import { setTimeout as delay } from "node:timers/promises";

const [name, phase, ...args] = process.argv.slice(2);
const origin = "https://127.0.0.1:3619";
const port = 5619;

function check(ok) {
  if (!ok) throw new Error("Snapshot safety check failed");
}

async function identity(tx) {
  const [row] = await tx.$queryRaw`
    SELECT current_database()::text AS db, host(inet_server_addr()) AS host,
           inet_server_port() AS port`;
  check(row.db === name && row.host === "127.0.0.1" && row.port === port);
}

async function tables(tx) {
  const rows = await tx.$queryRaw`
    SELECT tablename::text AS tablename FROM pg_tables WHERE schemaname = 'public'
      AND tablename <> '_prisma_migrations'`;
  return rows.map(({ tablename }) => {
    check(/^[A-Za-z][A-Za-z0-9_]*$/.test(tablename));
    return `public."${tablename}"`;
  });
}

// The unmodified seed CLI opens separate connections. Check each statement
// on the actual writing connection, including both facet replacement batches.
async function guardEmptyTables(tx) {
  await identity(tx);
  const names = await tables(tx);
  check(
    names.includes('public."RuleTemplate"') &&
      names.includes('public."PublishedRule"'),
  );
  for (const table of names) {
    const rows = await tx.$queryRawUnsafe(`SELECT 1 FROM ${table} LIMIT 1`);
    check(rows.length === 0);
  }
  await tx.$executeRawUnsafe(`
    CREATE FUNCTION public.snapshot_guard() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      IF current_database() IS DISTINCT FROM TG_ARGV[0]
         OR inet_server_addr() IS DISTINCT FROM inet '127.0.0.1'
         OR inet_server_port() IS DISTINCT FROM 5619 THEN
        RAISE EXCEPTION 'Wrong snapshot database';
      END IF;
      RETURN NULL;
    END; $$`);
  for (const table of names) {
    await tx.$executeRawUnsafe(`CREATE TRIGGER snapshot_guard
      BEFORE INSERT OR UPDATE OR DELETE OR TRUNCATE ON ${table}
      FOR EACH STATEMENT EXECUTE FUNCTION public.snapshot_guard('${name}')`);
  }
}

async function seeded(tx) {
  await identity(tx);
  const matches =
    (await tx.ruleTemplate.count()) === 13 &&
    (await tx.publishedRule.count()) === 4;
  if (!matches) console.log("Unexpected seed counts.");
  check(matches);
}

function run(command, argv, env) {
  const result = spawnSync(command, argv, { env, stdio: "ignore" });
  if (result.status !== 0) {
    process.exitCode = result.status || 1;
    throw new Error("Snapshot command failed");
  }
}

async function prepare(prisma, env) {
  await prisma.$transaction(async (tx) => {
    await identity(tx);
    const rows =
      await tx.$queryRaw`SELECT 1 FROM pg_tables WHERE schemaname = 'public' LIMIT 1`;
    check(rows.length === 0);
  });
  console.log(
    `Preflight passed for ${name} on port ${port}. Applying migrations.`,
  );
  run("node_modules/.bin/prisma", ["migrate", "deploy"], env);
  await prisma.$transaction(guardEmptyTables);
  console.log("Empty database verified. Seeding with write guards.");
  // Prisma launches tsx by name, outside an npm script's local PATH.
  const bin = resolve("node_modules/.bin");
  accessSync(join(bin, "tsx"), constants.X_OK);
  console.log("Local seed tool verified.");
  run("node_modules/.bin/prisma", ["db", "seed"], {
    ...env,
    PATH: [dirname(process.execPath), bin, env.PATH].join(delimiter),
  });
  console.log("Seed command completed. Checking seeded rows.");
  await prisma.$transaction(async (tx) => {
    await seeded(tx);
    for (const table of await tables(tx)) {
      await tx.$executeRawUnsafe(`DROP TRIGGER snapshot_guard ON ${table}`);
    }
    await tx.$executeRawUnsafe("DROP FUNCTION public.snapshot_guard()");
  });
  console.log("Verified 13 templates and 4 Rules. Building the app.");
  run("npm", ["run", "build"], env);
}

function templates() {
  return new Promise((resolve, reject) => {
    const req = get(
      `${origin}/api/templates`,
      { rejectUnauthorized: false },
      async (res) => {
        try {
          if ([502, 503].includes(res.statusCode)) {
            res.resume();
            return resolve(false);
          }
          check(res.statusCode === 200);
          let body = "";
          for await (const chunk of res) body += chunk;
          const rows = JSON.parse(body).templates;
          check(Array.isArray(rows) && rows.length === 13);
          check(rows.every((row) => row.id && row.slug));
          check(new Set(rows.map((row) => row.id)).size === 13);
          check(new Set(rows.map((row) => row.slug)).size === 13);
          resolve(true);
        } catch (error) {
          reject(error);
        }
      },
    );
    req.setTimeout(5000, () => req.destroy());
    req.on("error", (error) =>
      error.code === "ECONNREFUSED" ? resolve(false) : reject(error),
    );
  });
}

async function compare(prisma, env) {
  await prisma.$transaction(seeded);
  const server = spawn(process.execPath, ["scripts/serve-e2e.mjs"], {
    env,
    stdio: "ignore",
  });
  try {
    const until = Date.now() + 60_000;
    do {
      await delay(250);
      check(
        Date.now() < until && server.exitCode === null && !server.signalCode,
      );
    } while (!(await templates()));
    console.log(
      "Running server returned 13 distinct templates. Starting visual checks.",
    );

    // Use the same projects, assertions and local certificate policy. The
    // seeded server is already ready. No database settings reach the workers.
    writeFileSync(
      "playwright.snapshot.config.ts",
      'import config from "./playwright.config";\nexport default { ...config, webServer: undefined };\n',
      { flag: "wx" },
    );
    const result = spawnSync(
      "node_modules/.bin/playwright",
      [
        "test",
        "--config=playwright.snapshot.config.ts",
        "--reporter=json",
        ...args,
      ],
      {
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
        maxBuffer: 64 * 1024 * 1024,
      },
    );
    process.exitCode = result.status ?? 1;
    const report = JSON.parse(result.stdout);
    const cases = report.suites.flatMap((file) =>
      file.suites.flatMap((suite) => suite.specs),
    );
    const seen = new Set();
    let passed = 0;
    for (const spec of cases) {
      for (const test of spec.tests) {
        const last = test.results.at(-1);
        const actual = last.attachments.find((a) =>
          a.name.endsWith("-actual.png"),
        );
        const title = spec.title;
        check(/^[a-z0-9 ]+$/.test(title) && /^[a-z]+$/.test(test.projectName));
        check(!seen.has(test.projectName + title));
        seen.add(test.projectName + title);
        const image = actual?.path && readFileSync(actual.path);
        const details = image
          ? ` ${image.readUInt32BE(16)}x${image.readUInt32BE(20)} ${createHash("sha256").update(image).digest("hex")}`
          : "";
        console.log(
          `Snapshot ${test.projectName} ${title} ${last.status}${details}`,
        );
        if (last.status === "passed") passed++;
      }
    }
    check(seen.size === passed);
    check(passed === (args.includes("--update-snapshots=all") ? 1 : 20));
  } finally {
    server.kill("SIGTERM");
  }
}

async function main() {
  check(/^cr_maint_619_[a-f0-9]{24}$/.test(name));
  check(phase === "prepare" || phase === "compare");
  check(
    !process.env.BASE_URL && !process.env.E2E_SERVER_LOG && !process.env.CI,
  );
  check(
    !process.env.CLOUDRON_MAIL_SMTP_SERVER && process.env.E2E_PORT === "3619",
  );
  const password = readFileSync(0, "utf8");
  check(/^[a-f0-9]{64}$/.test(password));
  for (const key of [
    "CLOUDRON_POSTGRESQL_URL",
    "DATABASE_URL",
    "TEST_DATABASE_URL",
  ]) {
    check(process.env[key] === "");
  }
  const url = `postgresql://postgres:${password}@127.0.0.1:${port}/${name}`;
  const env = {
    ...process.env,
    CLOUDRON_POSTGRESQL_URL: url,
    CLOUDRON_APP_ORIGIN: origin,
    ENABLE_PRESS: "false",
    ENABLE_KIT: "false",
    ENABLE_PRIVACY_POLICY: "false",
    ENABLE_TERMS: "false",
  };
  const prisma = new PrismaClient({ datasourceUrl: url, log: [] });
  try {
    await (phase === "prepare" ? prepare : compare)(prisma, env);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch(() => {
  console.error("Snapshot run failed. Check the last completed step.");
  process.exitCode ||= 1;
});
