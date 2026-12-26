import type { Prisma, PrismaClient } from "@prisma/client";

/**
 * For test steps that empty or overwrite tables. A wrong address is refused
 * before anything connects. The name is read on the connection `work` then uses,
 * because two calls on `prisma` may take two connections.
 */
export async function onThrowawayDatabase<T>(
  prisma: PrismaClient,
  databaseUrl: string,
  work: (_tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  const refusal =
    "TEST_DATABASE_URL must name a throwaway database on this machine, on a port other than 5432.";
  const { hostname, port, pathname, searchParams } = new URL(databaseUrl);
  if (
    (hostname !== "127.0.0.1" && hostname !== "localhost") ||
    searchParams.has("host") ||
    port === "" ||
    // The development database in docker-compose.yml.
    port === "5432"
  ) {
    throw new Error(refusal);
  }
  return prisma.$transaction(async (tx) => {
    const [{ name }] = await tx.$queryRaw<{ name: string }[]>`
      SELECT current_database()::text AS name`;
    if (name !== pathname.slice(1)) throw new Error(refusal);
    return work(tx);
  });
}
