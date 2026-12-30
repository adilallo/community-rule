import { Prisma } from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../lib/logger", () => ({ logger: { warn: vi.fn() } }));

import { logger } from "../../lib/logger";
import { PdfWaitError, onePdfAtATime } from "../../lib/server/onePdfAtATime";
import { freePdfLock } from "../utils/pdfLock";

function heldWork() {
  let finish = () => {};
  const held = new Promise<void>((resolve) => {
    finish = resolve;
  });
  return { finish: () => finish(), work: vi.fn(() => held) };
}

describe("onePdfAtATime", () => {
  let db: ReturnType<typeof freePdfLock>;

  beforeEach(() => {
    db = freePdfLock();
  });

  it("starts each one when the one before has ended, in order", async () => {
    const first = heldWork();
    const second = heldWork();
    const third = heldWork();
    const all = [first, second, third].map(({ work }) =>
      onePdfAtATime(db, work),
    );
    await vi.waitFor(() => expect(first.work).toHaveBeenCalled());
    expect(second.work).not.toHaveBeenCalled();

    first.finish();
    await vi.waitFor(() => expect(second.work).toHaveBeenCalled());
    expect(third.work).not.toHaveBeenCalled();

    second.finish();
    third.finish();
    await Promise.all(all);
    expect(third.work).toHaveBeenCalledTimes(1);
  });

  it("goes on after one that fails, and passes the failure on", async () => {
    const failed = onePdfAtATime(db, async () => {
      throw new Error("no PDF");
    });
    const next = onePdfAtATime(db, async () => "made");
    await expect(failed).rejects.toThrow("no PDF");
    await expect(next).resolves.toBe("made");
  });

  it("is one line for every copy of the file", async () => {
    const first = heldWork();
    const waiting = onePdfAtATime(db, first.work);
    vi.resetModules();
    const other = await import("../../lib/server/onePdfAtATime");
    expect(other.onePdfAtATime).not.toBe(onePdfAtATime);

    const work = vi.fn(async () => {});
    const second = other.onePdfAtATime(db, work);
    await vi.waitFor(() => expect(first.work).toHaveBeenCalled());
    expect(work).not.toHaveBeenCalled();

    first.finish();
    await Promise.all([waiting, second]);
    expect(work).toHaveBeenCalledTimes(1);
  });

  it("makes nothing without the lock, and lets the next one ask", async () => {
    const work = vi.fn(async () => "made");
    db.takeLock.mockRejectedValueOnce(new Error("no database"));
    await expect(onePdfAtATime(db, work)).rejects.toThrow("no database");
    expect(work).not.toHaveBeenCalled();
    await expect(onePdfAtATime(db, work)).resolves.toBe("made");
  });

  it("tells a wait that took too long from other failures", async () => {
    db.takeLock.mockRejectedValueOnce(
      new Prisma.PrismaClientKnownRequestError("Raw query failed", {
        code: "P2010",
        clientVersion: "6",
        meta: { code: "55P03" },
      }),
    );
    await expect(onePdfAtATime(db, async () => {})).rejects.toBeInstanceOf(
      PdfWaitError,
    );
  });

  it("asks for no lock when there is no PDF to make any more", async () => {
    const answer = onePdfAtATime(
      db,
      async () => "gone",
      () => true,
    );
    await expect(answer).resolves.toBe("gone");
    expect(db.$transaction).not.toHaveBeenCalled();
  });

  it("gives the PDF when only its lock was lost", async () => {
    db.$transaction.mockImplementationOnce(async (run) => {
      await run({ $executeRaw: db.takeLock });
      throw new Error("the connection is gone");
    });
    await expect(onePdfAtATime(db, async () => "made")).resolves.toBe("made");
    expect(logger.warn).toHaveBeenCalledTimes(1);
  });
});
