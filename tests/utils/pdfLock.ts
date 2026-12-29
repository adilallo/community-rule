import type { PrismaClient } from "@prisma/client";
import { expect, vi } from "vitest";

type Transaction = (
  _run: (_tx: { $executeRaw: () => Promise<unknown> }) => Promise<unknown>,
) => Promise<unknown>;

/** For tests without a database: nobody else makes a PDF, unless `takeLock` says so. */
export function freePdfLock() {
  const takeLock = vi.fn<() => Promise<unknown>>().mockResolvedValue(1);
  const $transaction = vi.fn<Transaction>((run) =>
    run({ $executeRaw: takeLock }),
  );
  return { takeLock, $transaction } as unknown as PrismaClient & {
    takeLock: typeof takeLock;
    $transaction: typeof $transaction;
  };
}

/** What a process that makes a PDF holds. `client` stands for that process. */
export async function holdPdfLock(client: PrismaClient): Promise<{
  release: () => Promise<void>;
}> {
  let release = () => {};
  let isHeld = () => {};
  const held = new Promise<void>((resolve) => {
    isHeld = resolve;
  });
  const ended = client.$transaction(
    async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(4)`;
      isHeld();
      await new Promise<void>((resolve) => {
        release = resolve;
      });
    },
    { timeout: 60_000 },
  );
  await Promise.race([held, ended]);
  return {
    release: async () => {
      release();
      await ended;
    },
  };
}

/**
 * Resolves once somebody waits for the lock. They must hold nothing else, on
 * that connection or in another open transaction, or the PDF being made could
 * wait for them.
 */
export async function untilPdfLockIsWaitedFor(
  client: PrismaClient,
): Promise<void> {
  await vi.waitFor(
    async () => {
      const waiting = await client.$queryRaw<{ alsoHeld: number }[]>`
        WITH here AS (
          SELECT oid FROM pg_database WHERE datname = current_database()
        ), pdf AS (
          SELECT pid, granted FROM pg_locks
          WHERE locktype = 'advisory' AND classid = 0 AND objid = 4
            AND objsubid = 1 AND database = (SELECT oid FROM here)
        )
        SELECT (
          SELECT count(*)::int FROM pg_locks AS lock
          JOIN pg_stat_activity AS session USING (pid)
          WHERE session.datid = (SELECT oid FROM here)
            AND session.backend_type = 'client backend'
            AND lock.granted AND lock.locktype <> 'virtualxid'
            AND lock.pid <> pg_backend_pid()
            AND lock.pid NOT IN (SELECT pid FROM pdf WHERE granted)
        ) AS "alsoHeld"
        FROM pdf WHERE NOT granted`;
      expect(waiting).toEqual([{ alsoHeld: 0 }]);
    },
    { timeout: 20_000, interval: 20 },
  );
}
