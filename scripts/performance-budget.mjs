#!/usr/bin/env node

/**
 * Opens pages of a local production build as a phone, with Lighthouse, and
 * holds them to performance-budgets.json. Exits 1 when a page is over.
 *
 *   npm run build && npm run start:e2e
 *   npm run performance:budget                          every route below
 *   npm run performance:budget -- /about /r/abcd-efgh   only these
 *
 * Set BUDGET_ORIGIN for a server on another port. Timings move with the load
 * on the machine; sizes and counts do not.
 */
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const DEFAULT_ORIGIN = "http://127.0.0.1:3010";

const ROUTES = [
  "/",
  "/about",
  "/learn",
  "/how-it-works",
  "/templates",
  "/workshops",
  "/blog/resolving-active-conflicts",
  "/use-cases/mutual-aid-colorado",
  "/use-cases/mutual-aid-colorado/rule",
  "/create",
  "/profile",
];

/** The limits were agreed for public pages. These two are reported, but do not fail the check. */
const RECORD_ONLY = ["/create", "/profile"];

export function isRecordOnly(route) {
  const { pathname } = new URL(route, DEFAULT_ORIGIN);
  return RECORD_ONLY.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

/** Another address would be loaded over and over, and its numbers are not the build's. */
export function localOrigin(value) {
  const url = new URL(value);
  if (!["127.0.0.1", "localhost", "[::1]"].includes(url.hostname)) {
    throw new Error(`${url.origin} is not on this machine.`);
  }
  return url.origin;
}

/** A full address given as a route would otherwise replace the local origin. */
export function localUrl(route, origin) {
  const { href } = new URL(route, origin);
  localOrigin(href);
  return href;
}

/** One row per limit. `actual` is null when Lighthouse cannot measure it on a page load. */
export function compareWithBudget(budget, audits) {
  const resources = new Map(
    (audits["resource-summary"]?.details?.items ?? []).map((item) => [
      item.resourceType,
      item,
    ]),
  );
  const row = (limit, max, actual) => ({
    limit,
    max,
    actual: actual ?? null,
    over: actual != null && actual > max,
  });
  return [
    ...budget.resourceSizes.map(({ resourceType, budget: max }) => {
      const bytes = resources.get(resourceType)?.transferSize;
      return row(
        `${resourceType} KB`,
        max,
        bytes == null ? null : bytes / 1024,
      );
    }),
    ...budget.resourceCounts.map(({ resourceType, budget: max }) =>
      row(
        `${resourceType} files`,
        max,
        resources.get(resourceType)?.requestCount,
      ),
    ),
    ...budget.timings.map(({ metric, budget: max }) =>
      row(metric, max, audits[metric]?.numericValue),
    ),
  ];
}

function measure(url) {
  const folder = mkdtempSync(path.join(tmpdir(), "performance-budget-"));
  const file = path.join(folder, "report.json");
  try {
    const run = spawnSync(
      path.join(ROOT, "node_modules/.bin/lighthouse"),
      [
        url,
        "--quiet",
        "--no-enable-error-reporting",
        "--only-categories=performance",
        "--output=json",
        `--output-path=${file}`,
        "--chrome-flags=--headless=new --no-first-run",
      ],
      {
        env: { ...process.env, CHROME_PATH: chromium.executablePath() },
        encoding: "utf8",
        timeout: 120_000,
      },
    );
    if (run.status !== 0) throw new Error(run.stderr || String(run.error));
    const report = JSON.parse(readFileSync(file, "utf8"));
    if (report.runtimeError) throw new Error(report.runtimeError.message);
    return report.audits;
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

const show = (value) =>
  value === null ? "not measured" : String(Math.round(value * 100) / 100);

async function main(args) {
  const origin = localOrigin(process.env.BUDGET_ORIGIN || DEFAULT_ORIGIN);
  try {
    await fetch(origin, { redirect: "manual" });
  } catch {
    console.log(`Nothing answers at ${origin}. Start the build first.`);
    return 1;
  }
  const [budget] = JSON.parse(
    readFileSync(path.join(ROOT, "performance-budgets.json"), "utf8"),
  );
  let failed = false;
  for (const route of args.length > 0 ? args : ROUTES) {
    let rows;
    try {
      rows = compareWithBudget(budget, measure(localUrl(route, origin)));
    } catch (error) {
      console.log(`\n${route}: could not be measured. ${error.message}`);
      failed = true;
      continue;
    }
    const over = rows.filter((row) => row.over);
    const recordOnly = isRecordOnly(route);
    if (over.length > 0 && !recordOnly) failed = true;
    const total = rows.find((row) => row.limit === "total KB");
    console.log(
      `\n${route}: ${show(total?.actual ?? null)} KB, ${over.length === 0 ? "within every limit" : `over ${over.length}`}${recordOnly ? " (recorded only)" : ""}`,
    );
    for (const { limit, max, actual } of over) {
      console.log(`  ${limit}: ${show(actual)}, limit ${max}`);
    }
    const unmeasured = rows.filter((row) => row.actual === null);
    if (unmeasured.length > 0) {
      console.log(
        `  not measured: ${unmeasured.map((row) => row.limit).join(", ")}`,
      );
    }
  }
  return failed ? 1 : 0;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  process.exitCode = await main(process.argv.slice(2));
}
