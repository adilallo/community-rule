import {
  isWholeLinkToken,
  type WrongInviteAccount,
} from "../create/confirmLinkPaths";
import { prisma } from "./db";
import { getSessionPepper } from "./env";
import { hashSessionToken } from "./hash";

/**
 * The invited address is only given to someone who holds the invitation's own
 * link and is logged in, so a made-up `next` names nobody.
 */
export async function findWrongInviteAccount(
  next: string,
  signedInEmail: string,
): Promise<WrongInviteAccount | null> {
  const [path, query] = next.split("?");
  if (path !== "/invite/confirm") return null;
  const token = new URLSearchParams(query).get("token") ?? "";
  if (!isWholeLinkToken(token)) return null;

  const row = await prisma.ruleStakeholder.findUnique({
    where: { inviteTokenHash: hashSessionToken(token, getSessionPepper()) },
    select: { email: true },
  });
  if (!row || row.email === signedInEmail.trim().toLowerCase()) return null;
  return { invitedEmail: row.email, signedInEmail };
}
