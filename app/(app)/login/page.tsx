import { redirect } from "next/navigation";
import type { WrongInviteAccount } from "../../../lib/create/confirmLinkPaths";
import { safeInternalPath } from "../../../lib/safeInternalPath";
import { isDatabaseConfigured } from "../../../lib/server/env";
import { getInviteSession, getSessionUser } from "../../../lib/server/session";
import { findWrongInviteAccount } from "../../../lib/server/wrongInviteAccount";
import LoginPageClient from "./LoginPageClient";

type Query = Record<string, string | string[] | undefined>;

type PageProps = {
  searchParams: Promise<Query>;
};

/** An address from an earlier version can still hold two people's emails here. */
const EMAIL_QUERY_KEYS = ["invited", "signedIn"];

function loginPathWithoutEmails(query: Query): string {
  const kept = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (EMAIL_QUERY_KEYS.includes(key)) continue;
    for (const item of [value].flat()) {
      if (item !== undefined) kept.append(key, item);
    }
  }
  const search = kept.toString();
  return search ? `/login?${search}` : "/login";
}

async function readSessionUser() {
  if (!isDatabaseConfigured()) return null;
  try {
    return await getSessionUser();
  } catch {
    return null;
  }
}

async function readInvitedEmail(): Promise<string | undefined> {
  if (!isDatabaseConfigured()) return undefined;
  try {
    return (await getInviteSession())?.user.email;
  } catch {
    return undefined;
  }
}

async function readWrongAccount(
  next: string,
): Promise<WrongInviteAccount | null> {
  const user = await readSessionUser();
  if (!user) return null;
  try {
    return await findWrongInviteAccount(next, user.email);
  } catch {
    return null;
  }
}

export default async function LoginPage({ searchParams }: PageProps) {
  const query = await searchParams;
  if (EMAIL_QUERY_KEYS.some((key) => key in query)) {
    redirect(loginPathWithoutEmails(query));
  }
  const { error, next } = query;
  // A failed link lands here with `error`; that message is for logged-in people too.
  if (!error && (await readSessionUser())) {
    redirect(typeof next === "string" ? safeInternalPath(next) : "/profile");
  }
  const wrongAccount =
    error === "stakeholder_wrong_account" && typeof next === "string"
      ? await readWrongAccount(next)
      : null;
  return (
    <LoginPageClient
      wrongAccount={wrongAccount}
      invitedEmail={await readInvitedEmail()}
    />
  );
}
