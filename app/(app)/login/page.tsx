import { redirect } from "next/navigation";
import { isPrivacyPolicyEnabled } from "../../../lib/privacyPolicyEnabled";
import { safeInternalPath } from "../../../lib/safeInternalPath";
import { isDatabaseConfigured } from "../../../lib/server/env";
import { getSessionUser } from "../../../lib/server/session";
import LoginPageClient from "./LoginPageClient";

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

async function isLoggedIn(): Promise<boolean> {
  if (!isDatabaseConfigured()) return false;
  try {
    return (await getSessionUser()) !== null;
  } catch {
    return false;
  }
}

export default async function LoginPage({ searchParams }: PageProps) {
  const { error, next } = await searchParams;
  // A failed link lands here with `error`; that message is for logged-in people too.
  if (!error && (await isLoggedIn())) {
    redirect(typeof next === "string" ? safeInternalPath(next) : "/profile");
  }
  return <LoginPageClient privacyEnabled={isPrivacyPolicyEnabled()} />;
}
