import { Prisma, type PrismaClient } from "@prisma/client";
import { logger } from "../logger";

const PDF_LOCK = 4;
const MINUTE_MS = 60 * 1000;

export const PDF_LIMITS = {
  waitMs: 5 * MINUTE_MS,
  /**
   * Far more than the slowest PDF. The app stops one that takes longer. The job
   * cannot, and past this another process may start one.
   */
  pdfMs: 10 * MINUTE_MS,
};

/** Another process is still making a PDF. Nothing was started. */
export class PdfWaitError extends Error {
  constructor() {
    super("Waited too long for another PDF");
  }
}

/** On the process, because each route can be built with its own copy of this file. */
const line = globalThis as unknown as { lastPdf?: Promise<void> };

const isLockTimeout = (err: unknown) =>
  err instanceof Prisma.PrismaClientKnownRequestError &&
  err.meta?.code === "55P03";

/** The lock ends with its connection, so a process that is killed frees it. */
async function whileLocked<T>(
  db: PrismaClient,
  work: () => Promise<T>,
): Promise<T> {
  const { waitMs, pdfMs } = PDF_LIMITS;
  let done: { result: T } | undefined;
  try {
    await db.$transaction(
      async (tx) => {
        await tx.$executeRaw`
          SELECT set_config('lock_timeout', ${String(waitMs)}, true),
            pg_advisory_xact_lock(${PDF_LOCK}::bigint)`.catch((err) => {
          throw isLockTimeout(err) ? new PdfWaitError() : err;
        });
        done = { result: await work() };
      },
      // The last minute is for a PDF process to end once it is stopped.
      { timeout: waitMs + pdfMs + MINUTE_MS, maxWait: 10_000 },
    );
  } catch (err) {
    if (!done) throw err;
    // The PDF is good. Only its lock was lost before the end.
    logger.warn({
      scope: "onePdfAtATime",
      message: "The lock ended before the PDF",
    });
  }
  return done!.result;
}

/**
 * The server has little memory, and a PDF with its fonts takes much of it.
 * Every PDF of the app and the hourly job waits here for the one before. Check
 * and read everything inside `work`, because it can change or go meanwhile.
 *
 * Never call this inside a transaction or while holding another lock (key 3, a
 * person's, a row's). The PDF being made may need that one, and then both wait.
 *
 * `noPdf` tells that `work` has none to make any more and need not wait for
 * another process.
 */
export function onePdfAtATime<T>(
  db: PrismaClient,
  work: () => Promise<T>,
  noPdf: () => boolean = () => false,
): Promise<T> {
  const done = (line.lastPdf ?? Promise.resolve()).then(() =>
    noPdf() ? work() : whileLocked(db, work),
  );
  // Without its result, or the last PDF would stay in memory.
  line.lastPdf = done.then(
    () => {},
    () => {},
  );
  return done;
}
