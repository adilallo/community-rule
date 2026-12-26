import type { PrismaClient } from "@prisma/client";
import { describe, expect, it, vi } from "vitest";
import { onThrowawayDatabase } from "../utils/throwawayDatabase";

/** A client connected to the database called `name`. */
function clientOn(name: string) {
  const tx = { $queryRaw: vi.fn(async () => [{ name }]) };
  const $transaction = vi.fn((run: (_client: typeof tx) => unknown) => run(tx));
  return {
    prisma: { $transaction } as unknown as PrismaClient,
    $transaction,
    tx,
  };
}

describe("onThrowawayDatabase", () => {
  it.each([
    ["another machine", "postgresql://db.example.org:5630/made_up"],
    ["a host parameter", "postgresql://127.0.0.1:5630/made_up?host=/tmp"],
    ["no port", "postgresql://127.0.0.1/made_up"],
    ["the development port", "postgresql://127.0.0.1:5432/made_up"],
  ])("refuses %s before it connects", async (_, url) => {
    const { prisma, $transaction } = clientOn("made_up");
    const work = vi.fn();
    await expect(onThrowawayDatabase(prisma, url, work)).rejects.toThrow(
      "throwaway database",
    );
    expect($transaction).not.toHaveBeenCalled();
    expect(work).not.toHaveBeenCalled();
  });

  it("refuses when the connection is to another database", async () => {
    const work = vi.fn();
    await expect(
      onThrowawayDatabase(
        clientOn("something_else").prisma,
        "postgresql://127.0.0.1:5630/made_up",
        work,
      ),
    ).rejects.toThrow("throwaway database");
    expect(work).not.toHaveBeenCalled();
  });

  it("gives the work the connection it checked", async () => {
    const { prisma, tx } = clientOn("made_up");
    const work = vi.fn(async () => "done");
    await expect(
      onThrowawayDatabase(
        prisma,
        "postgresql://localhost:5630/made_up?schema=other",
        work,
      ),
    ).resolves.toBe("done");
    expect(work).toHaveBeenCalledWith(tx);
  });
});
