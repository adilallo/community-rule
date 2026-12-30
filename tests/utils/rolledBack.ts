import type { PrismaClient } from "@prisma/client";

/** Runs whole-database jobs without keeping what they did. */
export async function rolledBack(
  prisma: PrismaClient,
  work: (_db: PrismaClient) => Promise<void>,
): Promise<void> {
  const undo = new Error("undo");
  await prisma
    .$transaction(
      async (tx) => {
        // A transaction of the job's own becomes part of this one.
        const db = new Proxy(tx, {
          get: (target, key) =>
            key === "$transaction"
              ? (run: (_tx: typeof tx) => unknown) => run(tx)
              : Reflect.get(target, key),
        });
        await work(db as unknown as PrismaClient);
        throw undo;
      },
      { timeout: 20_000 },
    )
    .catch((err) => {
      if (err !== undo) throw err;
    });
}
