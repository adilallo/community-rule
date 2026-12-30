import type { Prisma } from "@prisma/client";
import { sendingStoppedBefore } from "./inviteSendingTime";

export const INVITED_ROW_SELECT = {
  id: true,
  ruleId: true,
  email: true,
  userId: true,
  acceptedAt: true,
  sendingAt: true,
  user: { select: { email: true } },
} as const;

export type InvitedRow = {
  id: string;
  ruleId: string;
  email: string;
  userId: string | null;
  acceptedAt: Date | null;
  sendingAt: Date | null;
  user: { email: string } | null;
};

export type InvitedReader = { id: string; ruleId: string; to: string };

type Db = Pick<Prisma.TransactionClient, "ruleStakeholder" | "user">;

export function isInviteOnItsWay(row: InvitedRow): boolean {
  return row.sendingAt != null && row.sendingAt >= sendingStoppedBefore();
}

/**
 * True for a row that only an account can speak for: its invitation never went
 * out, or it was accepted and that account is gone. The Rule still opens for
 * such an address as soon as an account has it.
 */
function needsAccount(row: InvitedRow): boolean {
  if (row.userId || isInviteOnItsWay(row)) return false;
  return row.sendingAt != null || row.acceptedAt != null;
}

/** Leaves out the rows of people who cannot open the Rule and never could. */
export async function rowsOwedACopy<T extends InvitedRow>(
  db: Pick<Db, "user">,
  rows: T[],
): Promise<T[]> {
  const unsure = rows.filter(needsAccount).map((row) => row.email);
  if (unsure.length === 0) return rows;
  const accounts = await db.user.findMany({
    where: { email: { in: unsure } },
    select: { email: true },
  });
  const known = new Set(accounts.map((account) => account.email));
  return rows.filter((row) => !needsAccount(row) || known.has(row.email));
}

/**
 * An accepted row belongs to its account, whose address can change. The address
 * the invitation went to counts only on a row without an account.
 */
export function copyAddress(row: Pick<InvitedRow, "email" | "user">): string {
  return row.user?.email ?? row.email;
}

/** The rows whose {@link copyAddress} is `email`. */
export function hasCopyAddress(email: string) {
  return {
    OR: [{ user: { email } }, { userId: null, email }],
  } satisfies Prisma.RuleStakeholderWhereInput;
}

/**
 * The people who get a PDF when their Rule is deleted, one row per address:
 * everyone who can open it and everyone whose invitation was sent, also when
 * the link ran out. Not the owner, who can be on their own list.
 */
export async function loadInvitedReaders(
  db: Db,
  ruleIds: string[],
  owner: { id: string; email: string } | null,
): Promise<InvitedReader[]> {
  if (ruleIds.length === 0) return [];
  const rows = await db.ruleStakeholder.findMany({
    where: { ruleId: { in: ruleIds } },
    select: INVITED_ROW_SELECT,
  });
  const others = rows.filter(
    (row) =>
      !owner || (row.userId !== owner.id && copyAddress(row) !== owner.email),
  );
  const owed = await rowsOwedACopy(db, others);
  const readers = new Map<string, InvitedReader>();
  // An account can sit on the list twice: by login and by an older address.
  for (const row of [
    ...owed.filter((row) => row.userId),
    ...owed.filter((row) => !row.userId),
  ]) {
    const to = copyAddress(row);
    const key = `${row.ruleId} ${to}`;
    if (!readers.has(key)) {
      readers.set(key, { id: row.id, ruleId: row.ruleId, to });
    }
  }
  return [...readers.values()];
}
