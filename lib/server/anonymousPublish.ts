import { cookies } from "next/headers";
import { newSessionToken } from "./hash";

const ANON_PUBLISH_COOKIE = "cr_anon_pub";
const COOKIE_MAX_AGE_SEC = 60 * 60 * 24 * 30;
const TOKEN_MIN_LEN = 16;
const TOKEN_MAX_LEN = 128;

function cookieOptions(): {
  httpOnly: true;
  secure: boolean;
  sameSite: "lax";
  path: "/";
  maxAge: number;
} {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: COOKIE_MAX_AGE_SEC,
  };
}

/** Stable browser id so workshop tables on one network are not one IP bucket. */
export async function anonymousPublishBrowserId(): Promise<string> {
  const store = await cookies();
  const existing = store.get(ANON_PUBLISH_COOKIE)?.value?.trim() ?? "";
  if (
    existing.length >= TOKEN_MIN_LEN &&
    existing.length <= TOKEN_MAX_LEN
  ) {
    return existing;
  }
  const token = newSessionToken();
  store.set(ANON_PUBLISH_COOKIE, token, cookieOptions());
  return token;
}
