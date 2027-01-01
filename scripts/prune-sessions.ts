/**
 * Prune expired sessions, unused login/save-progress/email-change tokens
 * (and any draft they carry), old workshop inquiries, and uploaded files and
 * guest Rules nobody can reach any more. Invitation token hashes are left in
 * place so an expired link can still request a new one, until 30 days after
 * the Rule was deleted.
 *
 * Usage (from repo root):
 *   node --env-file=.env --import tsx scripts/prune-sessions.ts            # global sweep
 *   node --env-file=.env --import tsx scripts/prune-sessions.ts <userId>   # sessions for one user
 *   node --env-file=.env --import tsx scripts/prune-sessions.ts --list     # what the global sweep would delete; deletes nothing
 *
 * EXPIRED_CLEANUP_PAUSED=true holds back the global sweep only.
 *
 * Intentionally does NOT import `lib/server/session` — that module pulls in
 * `next/headers` which requires a Next request context. For ad-hoc DB
 * surgery we talk to Prisma directly.
 */
import { PrismaClient } from "@prisma/client";
import {
  listExpiredRecords,
  pruneExpiredRecords,
} from "../lib/server/pruneExpiredRecords";
import { deleteDiskFilesForUploadIds } from "../lib/server/uploads/deleteUploadedFiles";

const prisma = new PrismaClient();

async function printList(now: Date) {
  const list = await listExpiredRecords(prisma, now);
  console.log(`Would be deleted at ${now.toISOString()}. Nothing was deleted.`);
  for (const [kind, count] of Object.entries(list.counts)) {
    console.log(`${kind}: ${count}`);
  }
  for (const { id, createdAt } of list.rules) {
    console.log(`Rule  ${id}  ${createdAt.toISOString()}`);
  }
  for (const { id, createdAt } of list.uploads) {
    console.log(`File  ${id}  ${createdAt.toISOString()}`);
  }
  console.log(`Seeded or featured Rules, always kept: ${list.keptRules}`);
  if (list.problem) throw new Error(list.problem);
}

async function main() {
  const [userId, ...others] = process.argv.slice(2);
  const now = new Date();

  if (userId === "--list" && others.length === 0) return printList(now);
  // A mistyped option would pass for a user id and look like a finished run.
  if (others.length > 0 || userId?.startsWith("-")) {
    throw new Error("Give nothing, --list or one user id.");
  }

  if (userId) {
    const before = await prisma.session.count({ where: { userId } });
    const { count } = await prisma.session.deleteMany({
      where: {
        expiresAt: { lt: now },
        userId,
      },
    });
    const after = await prisma.session.count({ where: { userId } });
    console.log(
      JSON.stringify(
        {
          scope: userId,
          now: now.toISOString(),
          sessionsBefore: before,
          pruned: count,
          sessionsAfter: after,
        },
        null,
        2,
      ),
    );
    return;
  }

  if (process.env.EXPIRED_CLEANUP_PAUSED === "true") {
    console.log("EXPIRED_CLEANUP_PAUSED is true, so nothing was deleted.");
    return;
  }

  const result = await pruneExpiredRecords(prisma, now, {
    deleteUploadFiles: deleteDiskFilesForUploadIds,
  });
  console.log(
    JSON.stringify(
      {
        scope: "global",
        now: now.toISOString(),
        ...result,
      },
      null,
      2,
    ),
  );
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
