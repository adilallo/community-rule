import { type ChildProcess, spawn } from "node:child_process";
import { once } from "node:events";
import { PrismaClient } from "@prisma/client";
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

vi.mock("../../lib/logger", () => ({ logger: { warn: vi.fn() } }));

import { logger } from "../../lib/logger";
import {
  PDF_LIMITS,
  PdfWaitError,
  onePdfAtATime,
} from "../../lib/server/onePdfAtATime";
import { holdPdfLock, untilPdfLockIsWaitedFor } from "../utils/pdfLock";
import { onThrowawayDatabase } from "../utils/throwawayDatabase";

const databaseUrl = process.env.TEST_DATABASE_URL?.trim() ?? "";
const { waitMs } = PDF_LIMITS;

const MAKE_A_PDF = `
  const { setTimeout } = require("node:timers/promises");
  const { PrismaClient } = require("@prisma/client");
  const { onePdfAtATime } = require("./lib/server/onePdfAtATime.ts");
  const db = new PrismaClient({ log: [] });
  onePdfAtATime(db, async () => {
    console.log("starts");
    await setTimeout(Number(process.env.PDF_MS));
    console.log("is done");
  }).finally(() => db.$disconnect());`;

/**
 * One PDF at a time across processes. Changes no rows, but ends a connection.
 * Skipped unless TEST_DATABASE_URL is set (docs/testing-guide.md).
 */
describe.skipIf(databaseUrl === "")("One PDF at a time on Postgres", () => {
  let prisma: PrismaClient;
  /** Stands for another process. */
  let elsewhere: PrismaClient;
  let processes: ChildProcess[];
  let seen: string[];

  function start(name: string, pdfMs: number) {
    const child = spawn(
      process.execPath,
      ["--import", "tsx", "--eval", MAKE_A_PDF],
      {
        env: {
          NODE_ENV: "test",
          CLOUDRON_POSTGRESQL_URL: databaseUrl,
          PDF_MS: String(pdfMs),
        },
        stdio: ["ignore", "pipe", "inherit"],
      },
    );
    processes.push(child);
    child.stdout!.on("data", (chunk) => {
      for (const line of String(chunk).trim().split("\n")) {
        seen.push(`${name} ${line}`);
      }
    });
    return { child, ended: once(child, "close") };
  }

  const untilSeen = (line: string) =>
    vi.waitFor(() => expect(seen).toContain(line), {
      timeout: 20_000,
      interval: 20,
    });
  const holders = () =>
    elsewhere.$queryRaw<{ pid: number }[]>`
      SELECT pid FROM pg_locks
      WHERE locktype = 'advisory' AND classid = 0 AND objid = 4
        AND objsubid = 1 AND granted
        AND database = (
          SELECT oid FROM pg_database WHERE datname = current_database())`;

  beforeAll(async () => {
    prisma = new PrismaClient({ datasourceUrl: databaseUrl, log: [] });
    elsewhere = new PrismaClient({ datasourceUrl: databaseUrl, log: [] });
    await onThrowawayDatabase(prisma, databaseUrl, async () => {});
  });

  beforeEach(() => {
    processes = [];
    seen = [];
    vi.mocked(logger.warn).mockClear();
  });

  afterEach(() => {
    PDF_LIMITS.waitMs = waitMs;
    for (const child of processes) child.kill("SIGKILL");
  });

  afterAll(async () => {
    await prisma.$disconnect();
    await elsewhere.$disconnect();
  });

  // Prisma ends a transaction after 5 seconds unless told otherwise.
  it("lets another process wait for a PDF that takes over 5 seconds", async () => {
    const first = start("first", 6_000);
    await untilSeen("first starts");
    const second = start("second", 0);
    await untilPdfLockIsWaitedFor(prisma);

    expect(await first.ended).toEqual([0, null]);
    expect(await second.ended).toEqual([0, null]);
    expect(seen).toEqual([
      "first starts",
      "first is done",
      "second starts",
      "second is done",
    ]);
  }, 60_000);

  it("goes on when the process that makes a PDF is killed", async () => {
    const first = start("first", 60_000);
    await untilSeen("first starts");
    const second = start("second", 0);
    await untilPdfLockIsWaitedFor(prisma);

    first.child.kill("SIGKILL");
    expect(await second.ended).toEqual([0, null]);
    expect(seen).toEqual(["first starts", "second starts", "second is done"]);
  }, 60_000);

  it("waits only so long, and makes no PDF then", async () => {
    PDF_LIMITS.waitMs = 300;
    const work = vi.fn(async () => "made");
    const other = await holdPdfLock(elsewhere);
    await expect(onePdfAtATime(prisma, work)).rejects.toBeInstanceOf(
      PdfWaitError,
    );
    expect(work).not.toHaveBeenCalled();

    await other.release();
    await expect(onePdfAtATime(prisma, work)).resolves.toBe("made");
  });

  it("frees the lock when a PDF fails", async () => {
    const held: number[] = [];
    const failed = onePdfAtATime(prisma, async () => {
      held.push((await holders()).length);
      throw new Error("no PDF");
    });
    await expect(failed).rejects.toThrow("no PDF");
    expect(held).toEqual([1]);
    expect(await holders()).toEqual([]);
  });

  it("gives the PDF when the lock's connection ended before it", async () => {
    const made = onePdfAtATime(prisma, async () => {
      const [{ pid }] = await holders();
      await elsewhere.$queryRaw`SELECT pg_terminate_backend(${pid}::int)`;
      await vi.waitFor(async () => expect(await holders()).toEqual([]));
      return "made";
    });
    await expect(made).resolves.toBe("made");
    expect(logger.warn).toHaveBeenCalledTimes(1);
    await expect(onePdfAtATime(prisma, async () => "next")).resolves.toBe(
      "next",
    );
  });
});
