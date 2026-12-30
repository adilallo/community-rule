import type { PrismaClient } from "@prisma/client";
import { afterEach, expect, it, vi } from "vitest";
import { deleteAccount } from "../../lib/server/accountDeletion";
import { logger } from "../../lib/logger";

const { finishRuleDeletions } = vi.hoisted(() => ({
  finishRuleDeletions: vi.fn(),
}));
vi.mock("../../lib/server/finishRuleDeletions", () => ({
  finishRuleDeletions,
}));
vi.mock("../../lib/server/deletedRuleCopies", () => ({
  startDeletedRuleCopies: vi.fn(),
}));

const deletedAs = (outcome: { leftIds: string[] }) =>
  ({
    $transaction: vi
      .fn()
      .mockResolvedValue({ uploads: [], waitingIds: [], ...outcome }),
  }) as unknown as PrismaClient;
const ACCOUNT = { userId: "u1", origin: "https://example.org" };

afterEach(() => {
  vi.restoreAllMocks();
});

it("counts as done when other people's Rules cannot be finished right after it", async () => {
  const logged = vi.spyOn(logger, "error").mockImplementation(() => {});
  finishRuleDeletions.mockRejectedValueOnce(new Error("no connection"));

  await expect(
    deleteAccount(deletedAs({ leftIds: ["r1"] }), ACCOUNT),
  ).resolves.toBeUndefined();

  expect(finishRuleDeletions).toHaveBeenCalledWith(expect.anything(), ["r1"]);
  expect(logged).toHaveBeenCalledWith(
    expect.objectContaining({ message: "no connection" }),
  );
});

it("still fails when the account itself cannot be deleted", async () => {
  const db = {
    $transaction: vi.fn().mockRejectedValue(new Error("no connection")),
  } as unknown as PrismaClient;
  await expect(deleteAccount(db, ACCOUNT)).rejects.toThrow("no connection");
});
